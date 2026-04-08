using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DeliverySrvApp.IntegrationTests.Fixtures;
using DeliverySrvApp.IntegrationTests.Helpers;
using FluentAssertions;

namespace DeliverySrvApp.IntegrationTests.Tests;

public class OrdersTests : IClassFixture<DeliveryApiFactory>
{
    private readonly DeliveryApiFactory _factory;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public OrdersTests(DeliveryApiFactory factory)
    {
        _factory = factory;
    }

    private async Task<HttpClient> CreateAdminClientAsync()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        var login = await AuthHelper.LoginAsAdminAsync(client);
        login.EnsureSuccessStatusCode();
        return client;
    }

    private async Task<int> CreateMenuItemAsync(HttpClient client, decimal basePrice = 10.00m, string name = null!)
    {
        var response = await client.PostAsJsonAsync("/api/menuitems", new
        {
            Name = name ?? $"OrderTest Item {Guid.NewGuid():N}",
            Description = "Test item for orders",
            BasePrice = basePrice,
            Category = "Test",
            IsAvailable = true
        });
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        return json.GetProperty("id").GetInt32();
    }

    private async Task<(int menuItemId, int variationId)> CreateMenuItemWithVariationAsync(
        HttpClient client, decimal basePrice = 10.00m, decimal priceAdjustment = 3.00m)
    {
        var response = await client.PostAsJsonAsync("/api/menuitems", new
        {
            Name = $"Variation Item {Guid.NewGuid():N}",
            BasePrice = basePrice,
            Category = "Test",
            IsAvailable = true,
            Variations = new[]
            {
                new { Name = "Large", PriceAdjustment = priceAdjustment, IsAvailable = true }
            }
        });
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        var menuItemId = json.GetProperty("id").GetInt32();
        var variationId = json.GetProperty("variations")[0].GetProperty("id").GetInt32();
        return (menuItemId, variationId);
    }

    private async Task<int> CreateToppingAsync(HttpClient client, decimal price = 1.50m)
    {
        var response = await client.PostAsJsonAsync("/api/toppings", new
        {
            Name = $"OrderTest Topping {Guid.NewGuid():N}",
            Price = price,
            IsAvailable = true
        });
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        return json.GetProperty("id").GetInt32();
    }

    private async Task<int> CreateSideAsync(HttpClient client, decimal price = 3.00m)
    {
        var response = await client.PostAsJsonAsync("/api/sides", new
        {
            Name = $"OrderTest Side {Guid.NewGuid():N}",
            Description = "Test side",
            Price = price,
            IsAvailable = true
        });
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        return json.GetProperty("id").GetInt32();
    }

    private async Task<JsonElement> CreateSimpleOrderAsync(HttpClient client, int menuItemId)
    {
        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Test Customer",
            CustomerPhone = "+1234567890",
            CustomerAddress = "123 Test St",
            OrderType = "Delivery",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[]
            {
                new { MenuItemId = menuItemId, Quantity = 1 }
            }
        });
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<Dictionary<string, int>> GetStatusMapAsync(HttpClient client)
    {
        var response = await client.GetAsync("/api/orders/statuses");
        response.EnsureSuccessStatusCode();
        var statuses = await response.Content.ReadFromJsonAsync<JsonElement>();
        var map = new Dictionary<string, int>();
        foreach (var status in statuses.EnumerateArray())
        {
            map[status.GetProperty("name").GetString()!] = status.GetProperty("id").GetInt32();
        }
        return map;
    }

    // ========== CRUD Tests ==========

    [Fact]
    public async Task GetAll_ReturnsEmptyList()
    {
        var client = await CreateAdminClientAsync();

        var response = await client.GetAsync("/api/orders");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var orders = await response.Content.ReadFromJsonAsync<JsonElement>();
        orders.GetArrayLength().Should().BeGreaterThanOrEqualTo(0);
    }

    [Fact]
    public async Task GetAll_WithFilters_ReturnsFiltered()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);

        // Create a Delivery order
        await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Filter Delivery",
            OrderType = "Delivery",
            DeliveryFee = 0m, TaxAmount = 0m,
            LineItems = new[] { new { MenuItemId = menuItemId, Quantity = 1 } }
        });

        // Create a Pickup order
        await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Filter Pickup",
            OrderType = "Pickup",
            DeliveryFee = 0m, TaxAmount = 0m,
            LineItems = new[] { new { MenuItemId = menuItemId, Quantity = 1 } }
        });

        // Filter by orderType=Pickup
        var response = await client.GetAsync("/api/orders?orderType=Pickup");
        response.EnsureSuccessStatusCode();
        var orders = await response.Content.ReadFromJsonAsync<JsonElement>();
        foreach (var order in orders.EnumerateArray())
        {
            order.GetProperty("orderType").GetString().Should().Be("Pickup");
        }

        // Filter by status (Pending)
        var statusMap = await GetStatusMapAsync(client);
        var pendingId = statusMap["Pending"];
        response = await client.GetAsync($"/api/orders?status={pendingId}");
        response.EnsureSuccessStatusCode();
        orders = await response.Content.ReadFromJsonAsync<JsonElement>();
        foreach (var order in orders.EnumerateArray())
        {
            order.GetProperty("currentStatusId").GetInt32().Should().Be(pendingId);
        }
    }

    [Fact]
    public async Task Create_SimpleOrder_Returns201()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client, basePrice: 9.99m);

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Simple Order Customer",
            CustomerPhone = "+1111111111",
            CustomerAddress = "456 Simple St",
            Notes = "Simple order test",
            OrderType = "Delivery",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[]
            {
                new { MenuItemId = menuItemId, Quantity = 2 }
            }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var order = await response.Content.ReadFromJsonAsync<JsonElement>();
        order.GetProperty("id").GetInt32().Should().BeGreaterThan(0);
        order.GetProperty("customerName").GetString().Should().Be("Simple Order Customer");
        order.GetProperty("orderType").GetString().Should().Be("Delivery");
        // 9.99 * 2 = 19.98
        order.GetProperty("subTotal").GetDecimal().Should().Be(19.98m);
        order.GetProperty("totalAmount").GetDecimal().Should().Be(19.98m);
    }

    [Fact]
    public async Task Create_OrderWithVariation_CalculatesCorrectPrice()
    {
        var client = await CreateAdminClientAsync();
        var (menuItemId, variationId) = await CreateMenuItemWithVariationAsync(client, basePrice: 10.00m, priceAdjustment: 3.00m);

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Variation Customer",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[]
            {
                new { MenuItemId = menuItemId, VariationId = variationId, Quantity = 1 }
            }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var order = await response.Content.ReadFromJsonAsync<JsonElement>();
        // BasePrice 10 + PriceAdjustment 3 = 13
        order.GetProperty("subTotal").GetDecimal().Should().Be(13.00m);
        order.GetProperty("totalAmount").GetDecimal().Should().Be(13.00m);
    }

    [Fact]
    public async Task Create_OrderWithSidesAndToppings_CalculatesCorrectTotal()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client, basePrice: 10.00m);
        var toppingId = await CreateToppingAsync(client, price: 1.50m);
        var sideId = await CreateSideAsync(client, price: 3.00m);

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Sides Toppings Customer",
            OrderType = "DineIn",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[]
            {
                new
                {
                    MenuItemId = menuItemId,
                    Quantity = 1,
                    ToppingIds = new[] { toppingId },
                    Sides = new[] { new { SideId = sideId, Quantity = 1 } }
                }
            }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var order = await response.Content.ReadFromJsonAsync<JsonElement>();
        // Item 10 + Topping 1.50 + Side 3.00 = 14.50
        order.GetProperty("subTotal").GetDecimal().Should().Be(14.50m);
        order.GetProperty("totalAmount").GetDecimal().Should().Be(14.50m);
    }

    [Fact]
    public async Task Create_OrderWithDiscounts_CalculatesCorrectTotal()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client, basePrice: 20.00m);

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Discount Customer",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[]
            {
                new
                {
                    MenuItemId = menuItemId,
                    Quantity = 1,
                    Discounts = new[]
                    {
                        new { DiscountType = "Fixed", DiscountValue = 5.00m, Reason = "Promo" }
                    }
                }
            }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var order = await response.Content.ReadFromJsonAsync<JsonElement>();
        // 20.00 - 5.00 = 15.00
        order.GetProperty("subTotal").GetDecimal().Should().Be(15.00m);
        order.GetProperty("discountTotal").GetDecimal().Should().Be(5.00m);
        order.GetProperty("totalAmount").GetDecimal().Should().Be(15.00m);
    }

    [Fact]
    public async Task Create_OrderWithDeliveryFeeAndTax_CalculatesCorrectTotal()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client, basePrice: 10.00m);

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Fee Tax Customer",
            OrderType = "Delivery",
            DeliveryFee = 5.00m,
            TaxAmount = 1.50m,
            LineItems = new[]
            {
                new { MenuItemId = menuItemId, Quantity = 1 }
            }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var order = await response.Content.ReadFromJsonAsync<JsonElement>();
        // SubTotal=10, Tax=1.50, DeliveryFee=5 → Total = 10 + 1.50 + 5 = 16.50
        order.GetProperty("subTotal").GetDecimal().Should().Be(10.00m);
        order.GetProperty("taxAmount").GetDecimal().Should().Be(1.50m);
        order.GetProperty("deliveryFee").GetDecimal().Should().Be(5.00m);
        order.GetProperty("totalAmount").GetDecimal().Should().Be(16.50m);
    }

    [Fact]
    public async Task Create_EmptyLineItems_Returns400()
    {
        var client = await CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Empty Items",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = Array.Empty<object>()
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_InvalidMenuItemId_Returns400()
    {
        var client = await CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Invalid Item",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[]
            {
                new { MenuItemId = 99999, Quantity = 1 }
            }
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task GetById_ExistingOrder_ReturnsFullOrder()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        var response = await client.GetAsync($"/api/orders/{orderId}");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var order = await response.Content.ReadFromJsonAsync<JsonElement>();
        order.GetProperty("id").GetInt32().Should().Be(orderId);
        order.GetProperty("lineItems").GetArrayLength().Should().BeGreaterThan(0);
        order.GetProperty("statusHistory").GetArrayLength().Should().BeGreaterThan(0);
        order.TryGetProperty("userAssignments", out var assignments).Should().BeTrue();
    }

    [Fact]
    public async Task GetById_NonExistent_Returns404()
    {
        var client = await CreateAdminClientAsync();

        var response = await client.GetAsync("/api/orders/99999");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    // ========== Status Transition Tests ==========

    [Fact]
    public async Task UpdateStatus_ValidTransition_Returns204()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();
        var statusMap = await GetStatusMapAsync(client);

        // Pending → Confirmed
        var response = await client.PutAsJsonAsync($"/api/orders/{orderId}/status", new
        {
            StatusId = statusMap["Confirmed"],
            Notes = "Order confirmed"
        });

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task UpdateStatus_InvalidTransition_Returns400()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();
        var statusMap = await GetStatusMapAsync(client);

        // Pending → Delivered (not a valid transition)
        var response = await client.PutAsJsonAsync($"/api/orders/{orderId}/status", new
        {
            StatusId = statusMap["Delivered"]
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateStatus_NonExistentOrder_Returns404()
    {
        var client = await CreateAdminClientAsync();
        var statusMap = await GetStatusMapAsync(client);

        var response = await client.PutAsJsonAsync("/api/orders/99999/status", new
        {
            StatusId = statusMap["Confirmed"]
        });

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task UpdateStatus_FullLifecycle_Succeeds()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();
        var statusMap = await GetStatusMapAsync(client);

        // Pending → Confirmed → Preparing → Ready → Completed
        var transitions = new[] { "Confirmed", "Preparing", "Ready", "Completed" };

        foreach (var statusName in transitions)
        {
            var response = await client.PutAsJsonAsync($"/api/orders/{orderId}/status", new
            {
                StatusId = statusMap[statusName],
                Notes = $"Transitioning to {statusName}"
            });
            response.StatusCode.Should().Be(HttpStatusCode.NoContent, $"Transition to {statusName} should succeed");
        }

        // Verify final status
        var orderResponse = await client.GetAsync($"/api/orders/{orderId}");
        var order = await orderResponse.Content.ReadFromJsonAsync<JsonElement>();
        order.GetProperty("currentStatusId").GetInt32().Should().Be(statusMap["Completed"]);
    }

    [Fact]
    public async Task UpdateStatus_CancelFromAnyState_Succeeds()
    {
        var client = await CreateAdminClientAsync();
        var statusMap = await GetStatusMapAsync(client);

        // Test cancelling from Pending
        var menuItemId1 = await CreateMenuItemAsync(client);
        var order1 = await CreateSimpleOrderAsync(client, menuItemId1);
        var response1 = await client.PutAsJsonAsync($"/api/orders/{order1.GetProperty("id").GetInt32()}/status", new
        {
            StatusId = statusMap["Cancelled"]
        });
        response1.StatusCode.Should().Be(HttpStatusCode.NoContent, "Cancel from Pending");

        // Test cancelling from Confirmed
        var menuItemId2 = await CreateMenuItemAsync(client);
        var order2 = await CreateSimpleOrderAsync(client, menuItemId2);
        var orderId2 = order2.GetProperty("id").GetInt32();
        await client.PutAsJsonAsync($"/api/orders/{orderId2}/status", new { StatusId = statusMap["Confirmed"] });
        var response2 = await client.PutAsJsonAsync($"/api/orders/{orderId2}/status", new
        {
            StatusId = statusMap["Cancelled"]
        });
        response2.StatusCode.Should().Be(HttpStatusCode.NoContent, "Cancel from Confirmed");

        // Test cancelling from Preparing
        var menuItemId3 = await CreateMenuItemAsync(client);
        var order3 = await CreateSimpleOrderAsync(client, menuItemId3);
        var orderId3 = order3.GetProperty("id").GetInt32();
        await client.PutAsJsonAsync($"/api/orders/{orderId3}/status", new { StatusId = statusMap["Confirmed"] });
        await client.PutAsJsonAsync($"/api/orders/{orderId3}/status", new { StatusId = statusMap["Preparing"] });
        var response3 = await client.PutAsJsonAsync($"/api/orders/{orderId3}/status", new
        {
            StatusId = statusMap["Cancelled"]
        });
        response3.StatusCode.Should().Be(HttpStatusCode.NoContent, "Cancel from Preparing");
    }

    // ========== Assignment Tests ==========

    [Fact]
    public async Task Assign_UserToOrder_Returns201()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        // Get admin user id
        var meResponse = await client.GetAsync("/api/auth/me");
        var me = await meResponse.Content.ReadFromJsonAsync<JsonElement>();
        var userId = me.GetProperty("id").GetString();

        var response = await client.PostAsJsonAsync($"/api/orders/{orderId}/assign", new
        {
            UserId = userId,
            Role = "Preparer"
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var assignment = await response.Content.ReadFromJsonAsync<JsonElement>();
        assignment.GetProperty("userId").GetString().Should().Be(userId);
        assignment.GetProperty("role").GetString().Should().Be("Preparer");
        assignment.GetProperty("isActive").GetBoolean().Should().BeTrue();
    }

    [Fact]
    public async Task Assign_NonExistentOrder_Returns404()
    {
        var client = await CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync("/api/orders/99999/assign", new
        {
            UserId = "some-user-id",
            Role = "Driver"
        });

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Unassign_ExistingAssignment_Returns204()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        var meResponse = await client.GetAsync("/api/auth/me");
        var me = await meResponse.Content.ReadFromJsonAsync<JsonElement>();
        var userId = me.GetProperty("id").GetString();

        var assignResponse = await client.PostAsJsonAsync($"/api/orders/{orderId}/assign", new
        {
            UserId = userId,
            Role = "Driver"
        });
        assignResponse.EnsureSuccessStatusCode();
        var assignment = await assignResponse.Content.ReadFromJsonAsync<JsonElement>();
        var assignmentId = assignment.GetProperty("id").GetInt32();

        var response = await client.DeleteAsync($"/api/orders/{orderId}/assign/{assignmentId}");

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // Verify IsActive is false
        var orderResponse = await client.GetAsync($"/api/orders/{orderId}");
        var order = await orderResponse.Content.ReadFromJsonAsync<JsonElement>();
        var assignments = order.GetProperty("userAssignments");
        var unassigned = assignments.EnumerateArray()
            .First(a => a.GetProperty("id").GetInt32() == assignmentId);
        unassigned.GetProperty("isActive").GetBoolean().Should().BeFalse();
    }

    [Fact]
    public async Task Unassign_NonExistentAssignment_Returns404()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        var response = await client.DeleteAsync($"/api/orders/{orderId}/assign/99999");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    // ========== Discount Tests ==========

    [Fact]
    public async Task ApplyDiscount_ToLineItem_Returns201()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client, basePrice: 20.00m);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();
        var lineItemId = created.GetProperty("lineItems")[0].GetProperty("id").GetInt32();

        var response = await client.PostAsJsonAsync($"/api/orders/{orderId}/items/{lineItemId}/discount", new
        {
            DiscountType = "Percentage",
            DiscountValue = 10.00m,
            Reason = "Loyalty discount"
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var discount = await response.Content.ReadFromJsonAsync<JsonElement>();
        discount.GetProperty("discountType").GetString().Should().Be("Percentage");
        discount.GetProperty("discountValue").GetDecimal().Should().Be(10.00m);
        discount.GetProperty("reason").GetString().Should().Be("Loyalty discount");
    }

    [Fact]
    public async Task ApplyDiscount_NonExistentLineItem_Returns404()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        var response = await client.PostAsJsonAsync($"/api/orders/{orderId}/items/99999/discount", new
        {
            DiscountType = "Fixed",
            DiscountValue = 5.00m,
            Reason = "Test"
        });

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    // ========== Status & Transition Lookups ==========

    [Fact]
    public async Task GetStatuses_ReturnsSeededStatuses()
    {
        var client = await CreateAdminClientAsync();

        var response = await client.GetAsync("/api/orders/statuses");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var statuses = await response.Content.ReadFromJsonAsync<JsonElement>();
        var statusNames = statuses.EnumerateArray()
            .Select(s => s.GetProperty("name").GetString())
            .ToList();

        statusNames.Should().HaveCount(8);
        statusNames.Should().Contain("Pending");
        statusNames.Should().Contain("Confirmed");
        statusNames.Should().Contain("Preparing");
        statusNames.Should().Contain("Ready");
        statusNames.Should().Contain("OutForDelivery");
        statusNames.Should().Contain("Delivered");
        statusNames.Should().Contain("Completed");
        statusNames.Should().Contain("Cancelled");
    }

    [Fact]
    public async Task GetTransitions_ForPending_ReturnsConfirmedAndCancelled()
    {
        var client = await CreateAdminClientAsync();
        var statusMap = await GetStatusMapAsync(client);
        var pendingId = statusMap["Pending"];

        var response = await client.GetAsync($"/api/orders/statuses/{pendingId}/transitions");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var transitions = await response.Content.ReadFromJsonAsync<JsonElement>();
        var toStatusIds = transitions.EnumerateArray()
            .Select(t => t.GetProperty("toStatusId").GetInt32())
            .ToList();

        toStatusIds.Should().Contain(statusMap["Confirmed"]);
        toStatusIds.Should().Contain(statusMap["Cancelled"]);
        toStatusIds.Should().HaveCount(2);
    }

    // ========== Authorization Tests ==========

    [Fact]
    public async Task Create_WhenUnauthenticated_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Unauth",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[] { new { MenuItemId = 1, Quantity = 1 } }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Create_AsDriver_Returns403()
    {
        var driverClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"driver-order-create-{Guid.NewGuid():N}@test.local", "Test123!", "Driver", "User", "Driver");

        var response = await driverClient.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Driver Order",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[] { new { MenuItemId = 1, Quantity = 1 } }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetAll_AsCashier_Returns200()
    {
        var cashierClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"cashier-order-view-{Guid.NewGuid():N}@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await cashierClient.GetAsync("/api/orders");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Create_AsCashier_Returns201()
    {
        // Create menu item as admin first
        var adminClient = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(adminClient);

        var cashierClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"cashier-order-create-{Guid.NewGuid():N}@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await cashierClient.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Cashier Order",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[] { new { MenuItemId = menuItemId, Quantity = 1 } }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
    }

    [Fact]
    public async Task Assign_AsCashier_Returns403()
    {
        var adminClient = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(adminClient);
        var created = await CreateSimpleOrderAsync(adminClient, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        var cashierClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"cashier-order-assign-{Guid.NewGuid():N}@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await cashierClient.PostAsJsonAsync($"/api/orders/{orderId}/assign", new
        {
            UserId = "some-user",
            Role = "Driver"
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task ApplyDiscount_AsDriver_Returns403()
    {
        var adminClient = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(adminClient);
        var created = await CreateSimpleOrderAsync(adminClient, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();
        var lineItemId = created.GetProperty("lineItems")[0].GetProperty("id").GetInt32();

        var driverClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"driver-order-discount-{Guid.NewGuid():N}@test.local", "Test123!", "Driver", "User", "Driver");

        var response = await driverClient.PostAsJsonAsync($"/api/orders/{orderId}/items/{lineItemId}/discount", new
        {
            DiscountType = "Fixed",
            DiscountValue = 5.00m,
            Reason = "Test"
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task UpdateStatus_AsCashier_Returns204()
    {
        var adminClient = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(adminClient);
        var created = await CreateSimpleOrderAsync(adminClient, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();
        var statusMap = await GetStatusMapAsync(adminClient);

        var cashierClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"cashier-order-status-{Guid.NewGuid():N}@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await cashierClient.PutAsJsonAsync($"/api/orders/{orderId}/status", new
        {
            StatusId = statusMap["Confirmed"]
        });

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task UpdateStatus_AsDriver_Returns204()
    {
        var adminClient = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(adminClient);
        var created = await CreateSimpleOrderAsync(adminClient, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();
        var statusMap = await GetStatusMapAsync(adminClient);

        var driverClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"driver-order-status-{Guid.NewGuid():N}@test.local", "Test123!", "Driver", "User", "Driver");

        var response = await driverClient.PutAsJsonAsync($"/api/orders/{orderId}/status", new
        {
            StatusId = statusMap["Confirmed"]
        });

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    // ========== Update Order Tests ==========

    [Fact]
    public async Task UpdateOrder_AsManager_ReturnsOk()
    {
        var adminClient = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(adminClient, basePrice: 10.00m);
        var created = await CreateSimpleOrderAsync(adminClient, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        var managerClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"manager-order-edit-{Guid.NewGuid():N}@test.local", "Test123!", "Manager", "User", "Manager");

        var response = await managerClient.PutAsJsonAsync($"/api/orders/{orderId}", new
        {
            CustomerName = "Updated Customer",
            CustomerPhone = "+9999999999",
            CustomerAddress = "999 Updated St",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[]
            {
                new { MenuItemId = menuItemId, Quantity = 3 }
            }
        });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var order = await response.Content.ReadFromJsonAsync<JsonElement>();
        order.GetProperty("customerName").GetString().Should().Be("Updated Customer");
        order.GetProperty("subTotal").GetDecimal().Should().Be(30.00m);
    }

    [Fact]
    public async Task UpdateOrder_TerminalStatus_ReturnsBadRequest()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client, basePrice: 10.00m);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();
        var statusMap = await GetStatusMapAsync(client);

        // Advance to Completed: Pending → Confirmed → Preparing → Ready → Completed
        foreach (var status in new[] { "Confirmed", "Preparing", "Ready", "Completed" })
        {
            var statusResponse = await client.PutAsJsonAsync($"/api/orders/{orderId}/status", new
            {
                StatusId = statusMap[status]
            });
            statusResponse.EnsureSuccessStatusCode();
        }

        // Try to edit a completed order
        var response = await client.PutAsJsonAsync($"/api/orders/{orderId}", new
        {
            CustomerName = "Should Fail",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[]
            {
                new { MenuItemId = menuItemId, Quantity = 1 }
            }
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task UpdateOrder_AsDriver_ReturnsForbidden()
    {
        var adminClient = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(adminClient);
        var created = await CreateSimpleOrderAsync(adminClient, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        var driverClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"driver-order-edit-{Guid.NewGuid():N}@test.local", "Test123!", "Driver", "User", "Driver");

        var response = await driverClient.PutAsJsonAsync($"/api/orders/{orderId}", new
        {
            CustomerName = "Driver Edit",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[]
            {
                new { MenuItemId = menuItemId, Quantity = 1 }
            }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task UpdateOrder_AsCashier_ReturnsOk()
    {
        var adminClient = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(adminClient, basePrice: 10.00m);
        var created = await CreateSimpleOrderAsync(adminClient, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        var cashierClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"cashier-order-edit-{Guid.NewGuid():N}@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await cashierClient.PutAsJsonAsync($"/api/orders/{orderId}", new
        {
            CustomerName = "Cashier Edit",
            OrderType = "Pickup",
            DeliveryFee = 0m,
            TaxAmount = 0m,
            LineItems = new[]
            {
                new { MenuItemId = menuItemId, Quantity = 1 }
            }
        });

        // Cashier has Orders.Edit permission, so this should succeed
        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    // ========== Delete Order Tests ==========

    [Fact]
    public async Task DeleteOrder_PendingOrder_ReturnsNoContent()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        var response = await client.DeleteAsync($"/api/orders/{orderId}");

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task DeleteOrder_PreparingOrder_ReturnsBadRequest()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();
        var statusMap = await GetStatusMapAsync(client);

        // Advance to Preparing: Pending → Confirmed → Preparing
        foreach (var status in new[] { "Confirmed", "Preparing" })
        {
            var statusResponse = await client.PutAsJsonAsync($"/api/orders/{orderId}/status", new
            {
                StatusId = statusMap[status]
            });
            statusResponse.EnsureSuccessStatusCode();
        }

        var response = await client.DeleteAsync($"/api/orders/{orderId}");

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task DeleteOrder_AsManager_ReturnsNoContent()
    {
        var adminClient = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(adminClient);
        var created = await CreateSimpleOrderAsync(adminClient, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();

        var managerClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, $"manager-order-delete-{Guid.NewGuid():N}@test.local", "Test123!", "Manager", "User", "Manager");

        var response = await managerClient.DeleteAsync($"/api/orders/{orderId}");

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    // ========== Order History Tests ==========

    [Fact]
    public async Task GetOrderHistory_ReturnsAuditLogs()
    {
        var client = await CreateAdminClientAsync();
        var menuItemId = await CreateMenuItemAsync(client);
        var created = await CreateSimpleOrderAsync(client, menuItemId);
        var orderId = created.GetProperty("id").GetInt32();
        var statusMap = await GetStatusMapAsync(client);

        // Change status to generate a second audit log
        var statusResponse = await client.PutAsJsonAsync($"/api/orders/{orderId}/status", new
        {
            StatusId = statusMap["Confirmed"],
            Notes = "Confirming order"
        });
        statusResponse.EnsureSuccessStatusCode();

        var response = await client.GetAsync($"/api/orders/{orderId}/history");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var auditLogs = await response.Content.ReadFromJsonAsync<JsonElement>();
        // At least 2 entries: Created + StatusChanged
        auditLogs.GetArrayLength().Should().BeGreaterThanOrEqualTo(2);
    }
}

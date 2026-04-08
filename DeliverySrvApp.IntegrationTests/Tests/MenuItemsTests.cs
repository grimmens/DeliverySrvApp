using System.Net;
using System.Net.Http.Json;
using DeliverySrvApp.ApiClient;
using DeliverySrvApp.ApiClient.Models;
using DeliverySrvApp.IntegrationTests.Fixtures;
using DeliverySrvApp.IntegrationTests.Helpers;
using FluentAssertions;

namespace DeliverySrvApp.IntegrationTests.Tests;

public class MenuItemsTests : IClassFixture<DeliveryApiFactory>
{
    private readonly DeliveryApiFactory _factory;

    public MenuItemsTests(DeliveryApiFactory factory)
    {
        _factory = factory;
    }

    private async Task<(HttpClient client, DeliveryApiClient api)> CreateAuthenticatedClientAsync()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        var login = await AuthHelper.LoginAsAdminAsync(client);
        login.EnsureSuccessStatusCode();
        var api = KiotaClientHelper.CreateApiClient(client);
        return (client, api);
    }

    [Fact]
    public async Task GetAll_ReturnsEmptyOrSeededList()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var items = await api.Api.MenuItems.GetAsync();

        items.Should().NotBeNull();
    }

    [Fact]
    public async Task Create_SimpleMenuItem_Returns201()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.MenuItems.PostAsync(new CreateMenuItemRequest
        {
            Name = "Test Burger",
            Description = "A juicy test burger",
            BasePrice = 9.99,
            Category = "Burgers",
            IsAvailable = true
        });

        created.Should().NotBeNull();
        created!.Id.Should().BeGreaterThan(0);
        created.Name.Should().Be("Test Burger");
        created.Description.Should().Be("A juicy test burger");
        created.BasePrice.Should().Be(9.99);
        created.Category.Should().Be("Burgers");
        created.IsAvailable.Should().BeTrue();
    }

    [Fact]
    public async Task Create_WithVariations_Returns201()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.MenuItems.PostAsync(new CreateMenuItemRequest
        {
            Name = "Pizza with Variations",
            Description = "Pizza",
            BasePrice = 12.00,
            Category = "Pizza",
            IsAvailable = true,
            Variations = new List<VariationRequest>
            {
                new() { Name = "Small", PriceAdjustment = -2.00, IsAvailable = true },
                new() { Name = "Large", PriceAdjustment = 3.00, IsAvailable = true }
            }
        });

        created.Should().NotBeNull();
        created!.Variations.Should().NotBeNull();
        created.Variations.Should().HaveCount(2);
        created.Variations.Should().Contain(v => v.Name == "Small" && v.PriceAdjustment == -2.00);
        created.Variations.Should().Contain(v => v.Name == "Large" && v.PriceAdjustment == 3.00);
    }

    [Fact]
    public async Task Create_WithToppingsAndSides_Returns201()
    {
        var (client, api) = await CreateAuthenticatedClientAsync();

        var topping = await api.Api.Toppings.PostAsync(new CreateToppingRequest
        {
            Name = "MI Topping 1",
            Price = 1.50,
            IsAvailable = true
        });
        var side = await api.Api.Sides.PostAsync(new CreateSideRequest
        {
            Name = "MI Side 1",
            Description = "Test side",
            Price = 3.00,
            IsAvailable = true
        });

        var created = await api.Api.MenuItems.PostAsync(new CreateMenuItemRequest
        {
            Name = "Burger with Toppings and Sides",
            BasePrice = 10.00,
            Category = "Burgers",
            IsAvailable = true,
            ToppingIds = new List<int?> { topping!.Id },
            SideIds = new List<int?> { side!.Id }
        });

        created.Should().NotBeNull();

        var fetched = await api.Api.MenuItems[created!.Id!.Value].GetAsync();
        fetched.Should().NotBeNull();
        fetched!.MenuItemToppings.Should().HaveCount(1);
        fetched.MenuItemToppings![0].ToppingId.Should().Be(topping.Id);
        fetched.MenuItemSides.Should().HaveCount(1);
        fetched.MenuItemSides![0].SideId.Should().Be(side.Id);
    }

    [Fact]
    public async Task Create_WithAllergens_Returns201()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var allergen = await api.Api.Allergens.PostAsync(new CreateAllergenRequest
        {
            Name = "MI Allergen Gluten",
            Icon = "🌾",
            IsAvailable = true
        });

        var created = await api.Api.MenuItems.PostAsync(new CreateMenuItemRequest
        {
            Name = "Burger with Allergens",
            BasePrice = 10.00,
            Category = "Burgers",
            IsAvailable = true,
            AllergenIds = new List<int?> { allergen!.Id }
        });

        created.Should().NotBeNull();

        var fetched = await api.Api.MenuItems[created!.Id!.Value].GetAsync();
        fetched.Should().NotBeNull();
        fetched!.MenuItemAllergens.Should().HaveCount(1);
        fetched.MenuItemAllergens![0].AllergenId.Should().Be(allergen.Id);
    }

    [Fact]
    public async Task Create_WithAllAssociations_Returns201()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var topping = await api.Api.Toppings.PostAsync(new CreateToppingRequest
        {
            Name = "MI All-Assoc Topping",
            Price = 1.00,
            IsAvailable = true
        });
        var side = await api.Api.Sides.PostAsync(new CreateSideRequest
        {
            Name = "MI All-Assoc Side",
            Description = "Side",
            Price = 2.00,
            IsAvailable = true
        });
        var allergen = await api.Api.Allergens.PostAsync(new CreateAllergenRequest
        {
            Name = "MI All-Assoc Allergen",
            Icon = "🥜",
            IsAvailable = true
        });

        var created = await api.Api.MenuItems.PostAsync(new CreateMenuItemRequest
        {
            Name = "Full MenuItem",
            Description = "Has everything",
            BasePrice = 15.00,
            Category = "Specials",
            IsAvailable = true,
            Variations = new List<VariationRequest>
            {
                new() { Name = "Regular", PriceAdjustment = 0, IsAvailable = true },
                new() { Name = "XL", PriceAdjustment = 5.00, IsAvailable = true }
            },
            ToppingIds = new List<int?> { topping!.Id },
            SideIds = new List<int?> { side!.Id },
            AllergenIds = new List<int?> { allergen!.Id }
        });

        created.Should().NotBeNull();
        created!.Variations.Should().HaveCount(2);

        var fetched = await api.Api.MenuItems[created.Id!.Value].GetAsync();
        fetched!.MenuItemToppings.Should().HaveCount(1);
        fetched.MenuItemSides.Should().HaveCount(1);
        fetched.MenuItemAllergens.Should().HaveCount(1);
        fetched.Variations.Should().HaveCount(2);
    }

    [Fact]
    public async Task GetById_ExistingItem_IncludesAllRelations()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var topping = await api.Api.Toppings.PostAsync(new CreateToppingRequest
        {
            Name = "MI Relations Topping",
            Price = 1.00,
            IsAvailable = true
        });
        var side = await api.Api.Sides.PostAsync(new CreateSideRequest
        {
            Name = "MI Relations Side",
            Description = "Side",
            Price = 2.00,
            IsAvailable = true
        });
        var allergen = await api.Api.Allergens.PostAsync(new CreateAllergenRequest
        {
            Name = "MI Relations Allergen",
            Icon = "🥛",
            IsAvailable = true
        });

        var created = await api.Api.MenuItems.PostAsync(new CreateMenuItemRequest
        {
            Name = "Relations MenuItem",
            BasePrice = 11.00,
            Category = "Test",
            IsAvailable = true,
            Variations = new List<VariationRequest>
            {
                new() { Name = "Med", PriceAdjustment = 1.00, IsAvailable = true }
            },
            ToppingIds = new List<int?> { topping!.Id },
            SideIds = new List<int?> { side!.Id },
            AllergenIds = new List<int?> { allergen!.Id }
        });

        var fetched = await api.Api.MenuItems[created!.Id!.Value].GetAsync();

        fetched.Should().NotBeNull();
        fetched!.Id.Should().Be(created.Id);
        fetched.Name.Should().Be("Relations MenuItem");
        fetched.BasePrice.Should().Be(11.00);
        fetched.Variations.Should().HaveCount(1);
        fetched.Variations![0].Name.Should().Be("Med");
        fetched.MenuItemToppings.Should().HaveCount(1);
        fetched.MenuItemSides.Should().HaveCount(1);
        fetched.MenuItemAllergens.Should().HaveCount(1);
    }

    [Fact]
    public async Task GetById_NonExistent_Returns404()
    {
        var (client, _) = await CreateAuthenticatedClientAsync();

        var response = await client.GetAsync("/api/menuitems/99999");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Update_AllFields_Returns204()
    {
        var (client, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.MenuItems.PostAsync(new CreateMenuItemRequest
        {
            Name = "Before Update MI",
            Description = "Old desc",
            BasePrice = 8.00,
            Category = "Old",
            IsAvailable = true,
            Variations = new List<VariationRequest>
            {
                new() { Name = "OldVar", PriceAdjustment = 1.00, IsAvailable = true }
            }
        });

        await api.Api.MenuItems[created!.Id!.Value].PutAsync(new UpdateMenuItemRequest
        {
            Name = "After Update MI",
            Description = "New desc",
            BasePrice = 12.00,
            Category = "New",
            IsAvailable = false,
            Variations = new List<VariationRequest>
            {
                new() { Name = "NewVar1", PriceAdjustment = 2.00, IsAvailable = true },
                new() { Name = "NewVar2", PriceAdjustment = 4.00, IsAvailable = false }
            }
        });

        var fetched = await api.Api.MenuItems[created.Id!.Value].GetAsync();

        fetched.Should().NotBeNull();
        fetched!.Name.Should().Be("After Update MI");
        fetched.Description.Should().Be("New desc");
        fetched.BasePrice.Should().Be(12.00);
        fetched.Category.Should().Be("New");
        fetched.IsAvailable.Should().BeFalse();
        fetched.Variations.Should().HaveCount(2);
        fetched.Variations.Should().Contain(v => v.Name == "NewVar1");
        fetched.Variations.Should().Contain(v => v.Name == "NewVar2");
    }

    [Fact]
    public async Task Update_ReplaceAssociations_Returns204()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var topping1 = await api.Api.Toppings.PostAsync(new CreateToppingRequest
        {
            Name = "MI Replace Topping1", Price = 1.00, IsAvailable = true
        });
        var topping2 = await api.Api.Toppings.PostAsync(new CreateToppingRequest
        {
            Name = "MI Replace Topping2", Price = 1.50, IsAvailable = true
        });
        var side1 = await api.Api.Sides.PostAsync(new CreateSideRequest
        {
            Name = "MI Replace Side1", Description = "S1", Price = 2.00, IsAvailable = true
        });
        var side2 = await api.Api.Sides.PostAsync(new CreateSideRequest
        {
            Name = "MI Replace Side2", Description = "S2", Price = 2.50, IsAvailable = true
        });
        var allergen1 = await api.Api.Allergens.PostAsync(new CreateAllergenRequest
        {
            Name = "MI Replace Allergen1", Icon = "🥜", IsAvailable = true
        });
        var allergen2 = await api.Api.Allergens.PostAsync(new CreateAllergenRequest
        {
            Name = "MI Replace Allergen2", Icon = "🌾", IsAvailable = true
        });

        var created = await api.Api.MenuItems.PostAsync(new CreateMenuItemRequest
        {
            Name = "Replace Assoc MI",
            BasePrice = 10.00,
            Category = "Test",
            IsAvailable = true,
            ToppingIds = new List<int?> { topping1!.Id },
            SideIds = new List<int?> { side1!.Id },
            AllergenIds = new List<int?> { allergen1!.Id }
        });

        // Update with different associations
        await api.Api.MenuItems[created!.Id!.Value].PutAsync(new UpdateMenuItemRequest
        {
            Name = "Replace Assoc MI",
            BasePrice = 10.00,
            Category = "Test",
            IsAvailable = true,
            ToppingIds = new List<int?> { topping2!.Id },
            SideIds = new List<int?> { side2!.Id },
            AllergenIds = new List<int?> { allergen2!.Id }
        });

        var fetched = await api.Api.MenuItems[created.Id!.Value].GetAsync();

        fetched!.MenuItemToppings.Should().HaveCount(1);
        fetched.MenuItemToppings![0].ToppingId.Should().Be(topping2.Id);
        fetched.MenuItemSides.Should().HaveCount(1);
        fetched.MenuItemSides![0].SideId.Should().Be(side2.Id);
        fetched.MenuItemAllergens.Should().HaveCount(1);
        fetched.MenuItemAllergens![0].AllergenId.Should().Be(allergen2.Id);
    }

    [Fact]
    public async Task Update_NonExistent_Returns404()
    {
        var (client, _) = await CreateAuthenticatedClientAsync();

        var response = await client.PutAsJsonAsync("/api/menuitems/99999", new
        {
            Name = "Ghost",
            BasePrice = 1.00,
            Category = "None",
            IsAvailable = true
        });

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Delete_ExistingItem_Returns204()
    {
        var (client, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.MenuItems.PostAsync(new CreateMenuItemRequest
        {
            Name = "To Delete MI",
            BasePrice = 5.00,
            Category = "Delete",
            IsAvailable = true
        });

        await api.Api.MenuItems[created!.Id!.Value].DeleteAsync();

        var response = await client.GetAsync($"/api/menuitems/{created.Id}");
        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Delete_NonExistent_Returns404()
    {
        var (client, _) = await CreateAuthenticatedClientAsync();

        var response = await client.DeleteAsync("/api/menuitems/99999");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_WhenUnauthenticated_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await client.PostAsJsonAsync("/api/menuitems", new
        {
            Name = "Unauthorized MI",
            BasePrice = 5.00,
            Category = "Test",
            IsAvailable = true
        });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Create_AsCashier_Returns403()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "cashier-mi-create@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await client.PostAsJsonAsync("/api/menuitems", new
        {
            Name = "Cashier MI",
            BasePrice = 5.00,
            Category = "Test",
            IsAvailable = true
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetAll_AsCashier_Returns200()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "cashier-mi-view@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await client.GetAsync("/api/menuitems");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Update_AsDriver_Returns403()
    {
        // Create a menu item as admin
        var adminClient = AuthHelper.CreateClientWithCookies(_factory);
        await AuthHelper.LoginAsAdminAsync(adminClient);
        var createResponse = await adminClient.PostAsJsonAsync("/api/menuitems", new
        {
            Name = "Driver Update MI",
            BasePrice = 5.00,
            Category = "Test",
            IsAvailable = true
        });
        createResponse.EnsureSuccessStatusCode();
        var created = await createResponse.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
        var id = created.GetProperty("id").GetInt32();

        var driverClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "driver-mi-update@test.local", "Test123!", "Driver", "User", "Driver");

        var response = await driverClient.PutAsJsonAsync($"/api/menuitems/{id}", new
        {
            Name = "Driver Updated",
            BasePrice = 5.00,
            Category = "Test",
            IsAvailable = true
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Delete_AsDriver_Returns403()
    {
        // Create a menu item as admin
        var adminClient = AuthHelper.CreateClientWithCookies(_factory);
        await AuthHelper.LoginAsAdminAsync(adminClient);
        var createResponse = await adminClient.PostAsJsonAsync("/api/menuitems", new
        {
            Name = "Driver Delete MI",
            BasePrice = 5.00,
            Category = "Test",
            IsAvailable = true
        });
        createResponse.EnsureSuccessStatusCode();
        var created = await createResponse.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
        var id = created.GetProperty("id").GetInt32();

        var driverClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "driver-mi-delete@test.local", "Test123!", "Driver", "User", "Driver");

        var response = await driverClient.DeleteAsync($"/api/menuitems/{id}");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }
}

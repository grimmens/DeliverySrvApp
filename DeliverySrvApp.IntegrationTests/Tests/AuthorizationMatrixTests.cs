using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DeliverySrvApp.IntegrationTests.Fixtures;
using DeliverySrvApp.IntegrationTests.Helpers;

namespace DeliverySrvApp.IntegrationTests.Tests;

public class AuthorizationMatrixTests : IClassFixture<DeliveryApiFactory>
{
    private readonly DeliveryApiFactory _factory;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    // Unique email counters to avoid collisions across parallel test runs
    private static int _userCounter;

    public AuthorizationMatrixTests(DeliveryApiFactory factory)
    {
        _factory = factory;
    }

    #region Role-Permission Matrix Definition

    // Roles to test
    private static readonly string[] Roles = ["GeneralManager", "Manager", "Cashier", "Driver"];

    // Permission → which roles have it
    private static readonly Dictionary<string, HashSet<string>> PermissionToRoles = new()
    {
        // MenuItems
        ["MenuItems.View"] = new HashSet<string> { "GeneralManager", "Manager", "Cashier" },
        ["MenuItems.Create"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["MenuItems.Edit"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["MenuItems.Delete"] = new HashSet<string> { "GeneralManager", "Manager" },

        // Toppings
        ["Toppings.View"] = new HashSet<string> { "GeneralManager", "Manager", "Cashier" },
        ["Toppings.Create"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Toppings.Edit"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Toppings.Delete"] = new HashSet<string> { "GeneralManager", "Manager" },

        // Sides
        ["Sides.View"] = new HashSet<string> { "GeneralManager", "Manager", "Cashier" },
        ["Sides.Create"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Sides.Edit"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Sides.Delete"] = new HashSet<string> { "GeneralManager", "Manager" },

        // Allergens
        ["Allergens.View"] = new HashSet<string> { "GeneralManager", "Manager", "Cashier" },
        ["Allergens.Create"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Allergens.Edit"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Allergens.Delete"] = new HashSet<string> { "GeneralManager", "Manager" },

        // Orders
        ["Orders.View"] = new HashSet<string> { "GeneralManager", "Manager", "Cashier", "Driver" },
        ["Orders.Create"] = new HashSet<string> { "GeneralManager", "Manager", "Cashier" },
        ["Orders.Edit"] = new HashSet<string> { "GeneralManager", "Manager", "Cashier" },
        ["Orders.UpdateStatus"] = new HashSet<string> { "GeneralManager", "Manager", "Cashier", "Driver" },
        ["Orders.Delete"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Orders.Assign"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Orders.ApplyDiscount"] = new HashSet<string> { "GeneralManager", "Manager" },

        // Users
        ["Users.View"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Users.Create"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Users.Edit"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Users.Delete"] = new HashSet<string> { "GeneralManager" },
        ["Users.ManageRoles"] = new HashSet<string> { "GeneralManager" },

        // Settings
        ["Settings.View"] = new HashSet<string> { "GeneralManager", "Manager" },
        ["Settings.Edit"] = new HashSet<string> { "GeneralManager" },
    };

    #endregion

    #region Endpoint Definitions

    private record EndpointDef(string Method, string UrlTemplate, string RequiredPermission, bool NeedsBody = false);

    // Endpoints that don't need pre-created resources (use id=999999 for non-existent)
    private static readonly EndpointDef[] SimpleEndpoints =
    [
        // MenuItems
        new("GET", "/api/menuitems", "MenuItems.View"),
        new("GET", "/api/menuitems/999999", "MenuItems.View"),
        new("POST", "/api/menuitems", "MenuItems.Create", true),
        new("PUT", "/api/menuitems/999999", "MenuItems.Edit", true),
        new("DELETE", "/api/menuitems/999999", "MenuItems.Delete"),

        // Toppings
        new("GET", "/api/toppings", "Toppings.View"),
        new("GET", "/api/toppings/999999", "Toppings.View"),
        new("POST", "/api/toppings", "Toppings.Create", true),
        new("PUT", "/api/toppings/999999", "Toppings.Edit", true),
        new("DELETE", "/api/toppings/999999", "Toppings.Delete"),

        // Sides
        new("GET", "/api/sides", "Sides.View"),
        new("GET", "/api/sides/999999", "Sides.View"),
        new("POST", "/api/sides", "Sides.Create", true),
        new("PUT", "/api/sides/999999", "Sides.Edit", true),
        new("DELETE", "/api/sides/999999", "Sides.Delete"),

        // Allergens
        new("GET", "/api/allergens", "Allergens.View"),
        new("GET", "/api/allergens/999999", "Allergens.View"),
        new("POST", "/api/allergens", "Allergens.Create", true),
        new("PUT", "/api/allergens/999999", "Allergens.Edit", true),
        new("DELETE", "/api/allergens/999999", "Allergens.Delete"),

        // Orders
        new("GET", "/api/orders", "Orders.View"),
        new("GET", "/api/orders/999999", "Orders.View"),
        new("POST", "/api/orders", "Orders.Create", true),
        new("PUT", "/api/orders/999999/status", "Orders.UpdateStatus", true),
        new("POST", "/api/orders/999999/assign", "Orders.Assign", true),
        new("DELETE", "/api/orders/999999/assign/999999", "Orders.Assign"),
        new("POST", "/api/orders/999999/items/999999/discount", "Orders.ApplyDiscount", true),
        new("PUT", "/api/orders/999999", "Orders.Edit", true),
        new("DELETE", "/api/orders/999999", "Orders.Delete"),
        new("GET", "/api/orders/999999/history", "Orders.View"),
        new("GET", "/api/orders/statuses", "Orders.View"),
        new("GET", "/api/orders/statuses/999999/transitions", "Orders.View"),

        // Users
        new("GET", "/api/users", "Users.View"),
        new("GET", "/api/users/nonexistent-id", "Users.View"),
        new("POST", "/api/users", "Users.Create", true),
        new("PUT", "/api/users/nonexistent-id", "Users.Edit", true),
        new("DELETE", "/api/users/nonexistent-id", "Users.Delete"),
        new("GET", "/api/users/roles", "Users.View"),
    ];

    // Auth endpoints (only need [Authorize], no specific permission)
    private static readonly (string Method, string Url, bool NeedsAuth, bool NeedsBody)[] AuthEndpoints =
    [
        ("POST", "/api/auth/login", false, true),    // public
        ("POST", "/api/auth/logout", true, false),     // [Authorize]
        ("GET", "/api/auth/me", true, false),          // [Authorize]
    ];

    #endregion

    #region Test Case Generation

    public static IEnumerable<object[]> GetRolePermissionTestCases()
    {
        foreach (var endpoint in SimpleEndpoints)
        {
            foreach (var role in Roles)
            {
                bool hasPermission = PermissionToRoles[endpoint.RequiredPermission].Contains(role);
                yield return new object[]
                {
                    role,
                    endpoint.Method,
                    endpoint.UrlTemplate,
                    endpoint.RequiredPermission,
                    hasPermission,
                    endpoint.NeedsBody
                };
            }
        }
    }

    public static IEnumerable<object[]> GetUnauthenticatedTestCases()
    {
        foreach (var endpoint in SimpleEndpoints)
        {
            yield return new object[]
            {
                endpoint.Method,
                endpoint.UrlTemplate,
                endpoint.NeedsBody
            };
        }
    }

    public static IEnumerable<object[]> GetAuthEndpointUnauthenticatedTestCases()
    {
        foreach (var (method, url, needsAuth, needsBody) in AuthEndpoints)
        {
            if (needsAuth)
            {
                yield return new object[] { method, url, needsBody };
            }
        }
    }

    #endregion

    #region Tests

    [Theory]
    [MemberData(nameof(GetRolePermissionTestCases))]
    public async Task Endpoint_WithRole_ReturnsExpectedStatus(
        string role, string method, string url, string permission, bool shouldSucceed, bool needsBody)
    {
        // Create a unique user for this test case
        var counter = Interlocked.Increment(ref _userCounter);
        var email = $"authmatrix-{role.ToLower()}-{counter}@test.local";

        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, email, "TestPass123!", "Test", role, role);

        try
        {
            var response = await SendRequestAsync(client, method, url, needsBody);

            if (shouldSucceed)
            {
                // Should NOT be 403 Forbidden
                Assert.NotEqual(HttpStatusCode.Forbidden, response.StatusCode);
                // Should NOT be 401 Unauthorized (we're logged in)
                Assert.NotEqual(HttpStatusCode.Unauthorized, response.StatusCode);
                // Accept any success or "expected failure" status (200, 201, 204, 400, 404)
                // 400/404 are acceptable because we use fake IDs — the point is auth passed
                var status = (int)response.StatusCode;
                Assert.True(status >= 200 && status < 500 && status != 403,
                    $"Expected success or 400/404 for {role} on {method} {url} (permission: {permission}), got {status}");
            }
            else
            {
                // Should be 403 Forbidden
                Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
            }
        }
        finally
        {
            client.Dispose();
        }
    }

    [Theory]
    [MemberData(nameof(GetUnauthenticatedTestCases))]
    public async Task Endpoint_Unauthenticated_Returns401(string method, string url, bool needsBody)
    {
        // Use a client with no auth cookies
        var client = AuthHelper.CreateClientWithCookies(_factory);

        try
        {
            var response = await SendRequestAsync(client, method, url, needsBody);

            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }
        finally
        {
            client.Dispose();
        }
    }

    [Theory]
    [MemberData(nameof(GetAuthEndpointUnauthenticatedTestCases))]
    public async Task AuthEndpoint_Unauthenticated_Returns401(string method, string url, bool needsBody)
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        try
        {
            var response = await SendRequestAsync(client, method, url, needsBody);

            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }
        finally
        {
            client.Dispose();
        }
    }

    [Fact]
    public async Task AuthLogin_IsPublic_Returns200Or401()
    {
        // Login endpoint should be accessible without auth
        var client = AuthHelper.CreateClientWithCookies(_factory);
        try
        {
            var response = await client.PostAsJsonAsync("/api/auth/login",
                new { Email = "nobody@test.local", Password = "wrong" });

            // Should get 401 (bad credentials), not 403 or redirect — endpoint is public
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }
        finally
        {
            client.Dispose();
        }
    }

    [Theory]
    [InlineData("GeneralManager")]
    [InlineData("Manager")]
    [InlineData("Cashier")]
    [InlineData("Driver")]
    public async Task AuthLogout_WithAnyRole_Returns200(string role)
    {
        var counter = Interlocked.Increment(ref _userCounter);
        var email = $"authmatrix-logout-{role.ToLower()}-{counter}@test.local";

        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, email, "TestPass123!", "Test", role, role);

        try
        {
            var response = await client.PostAsync("/api/auth/logout", null);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }
        finally
        {
            client.Dispose();
        }
    }

    [Theory]
    [InlineData("GeneralManager")]
    [InlineData("Manager")]
    [InlineData("Cashier")]
    [InlineData("Driver")]
    public async Task AuthMe_WithAnyRole_Returns200(string role)
    {
        var counter = Interlocked.Increment(ref _userCounter);
        var email = $"authmatrix-me-{role.ToLower()}-{counter}@test.local";

        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, email, "TestPass123!", "Test", role, role);

        try
        {
            var response = await client.GetAsync("/api/auth/me");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }
        finally
        {
            client.Dispose();
        }
    }

    #endregion

    #region Helpers

    private static async Task<HttpResponseMessage> SendRequestAsync(
        HttpClient client, string method, string url, bool needsBody)
    {
        return method switch
        {
            "GET" => await client.GetAsync(url),
            "POST" => await client.PostAsJsonAsync(url, GetDummyBody(method, url)),
            "PUT" => await client.PutAsJsonAsync(url, GetDummyBody(method, url)),
            "DELETE" => await client.DeleteAsync(url),
            _ => throw new ArgumentException($"Unsupported HTTP method: {method}")
        };
    }

    /// <summary>
    /// Returns a minimal request body appropriate for the endpoint.
    /// The body doesn't need to be valid — we only care about auth checks,
    /// which happen before model validation in the pipeline.
    /// For endpoints with non-existent IDs, 400/404 after auth passes is fine.
    /// </summary>
    private static object GetDummyBody(string method, string url)
    {
        // MenuItems
        if (url.Contains("/api/menuitems"))
            return new { Name = "AuthTest", Category = "Test", BasePrice = 1.0m, IsAvailable = true };

        // Toppings
        if (url.Contains("/api/toppings"))
            return new { Name = "AuthTest", Price = 0.5m, IsAvailable = true };

        // Sides
        if (url.Contains("/api/sides"))
            return new { Name = "AuthTest", Price = 1.0m, IsAvailable = true };

        // Allergens
        if (url.Contains("/api/allergens"))
            return new { Name = "AuthTest", Icon = "test" };

        // Orders
        if (url.Contains("/discount"))
            return new { DiscountType = "Fixed", DiscountValue = 1.0m, Reason = "Test" };
        if (url.Contains("/assign"))
            return new { UserId = "fake-user-id", Role = "Driver" };
        if (url.Contains("/status"))
            return new { StatusId = 1, Notes = "Test" };
        if (url.Contains("/api/orders"))
            return new { OrderType = "Pickup", LineItems = new[] { new { MenuItemId = 999, Quantity = 1 } } };

        // Users
        if (url.Contains("/api/users"))
            return new { Email = "authtest@test.local", Password = "TestPass123!", FirstName = "A", LastName = "B", Roles = new[] { "Cashier" }, IsActive = true };

        // Auth
        if (url.Contains("/api/auth/login"))
            return new { Email = "test@test.local", Password = "test" };

        return new { };
    }

    #endregion
}

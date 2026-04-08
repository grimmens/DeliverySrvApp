using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DeliverySrvApp.IntegrationTests.Fixtures;
using DeliverySrvApp.IntegrationTests.Helpers;
using FluentAssertions;

namespace DeliverySrvApp.IntegrationTests.Tests;

public class UsersTests : IClassFixture<DeliveryApiFactory>
{
    private readonly DeliveryApiFactory _factory;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public UsersTests(DeliveryApiFactory factory)
    {
        _factory = factory;
    }

    // ── CRUD Tests ──────────────────────────────────────────────────

    [Fact]
    public async Task GetAll_AsAdmin_ReturnsUsers()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        var response = await client.GetAsync("/api/users");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var users = await response.Content.ReadFromJsonAsync<List<UserDto>>(JsonOptions);
        users.Should().NotBeNull();
        users!.Count.Should().BeGreaterThanOrEqualTo(1);
        users.Should().Contain(u => u.Email == "admin@delivery.local");
    }

    [Fact]
    public async Task GetAll_IncludesRoles()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        var response = await client.GetAsync("/api/users");
        response.EnsureSuccessStatusCode();

        var users = await response.Content.ReadFromJsonAsync<List<UserDto>>(JsonOptions);
        users.Should().NotBeNull();
        foreach (var user in users!)
        {
            user.Roles.Should().NotBeNull();
        }
        users.Should().Contain(u => u.Roles.Contains("GeneralManager"));
    }

    [Fact]
    public async Task GetById_ExistingUser_Returns200()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        // Get admin user id from the list
        var listResponse = await client.GetAsync("/api/users");
        var users = await listResponse.Content.ReadFromJsonAsync<List<UserDto>>(JsonOptions);
        var admin = users!.First(u => u.Email == "admin@delivery.local");

        var response = await client.GetAsync($"/api/users/{admin.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var user = await response.Content.ReadFromJsonAsync<UserDto>(JsonOptions);
        user.Should().NotBeNull();
        user!.Email.Should().Be("admin@delivery.local");
        user.FirstName.Should().NotBeNullOrEmpty();
        user.LastName.Should().NotBeNullOrEmpty();
        user.IsActive.Should().BeTrue();
        user.Roles.Should().Contain("GeneralManager");
    }

    [Fact]
    public async Task GetById_NonExistent_Returns404()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        var response = await client.GetAsync("/api/users/nonexistent-id-12345");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_ValidUser_Returns201()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        var response = await client.PostAsJsonAsync("/api/users", new
        {
            Email = "newuser-create@test.local",
            Password = "TestPass1!",
            FirstName = "Test",
            LastName = "User",
            Roles = new[] { "Cashier" }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var user = await response.Content.ReadFromJsonAsync<UserDto>(JsonOptions);
        user.Should().NotBeNull();
        user!.Id.Should().NotBeNullOrEmpty();
        user.Email.Should().Be("newuser-create@test.local");
        user.FirstName.Should().Be("Test");
        user.LastName.Should().Be("User");
        user.IsActive.Should().BeTrue();
        user.Roles.Should().Contain("Cashier");
    }

    [Fact]
    public async Task Create_WithMultipleRoles_Returns201()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        var response = await client.PostAsJsonAsync("/api/users", new
        {
            Email = "multirole@test.local",
            Password = "TestPass1!",
            FirstName = "Multi",
            LastName = "Role",
            Roles = new[] { "Manager", "Cashier" }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var user = await response.Content.ReadFromJsonAsync<UserDto>(JsonOptions);
        user.Should().NotBeNull();
        user!.Roles.Should().Contain("Manager");
        user.Roles.Should().Contain("Cashier");
    }

    [Fact]
    public async Task Create_DuplicateEmail_Returns400()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        // Create first user
        await client.PostAsJsonAsync("/api/users", new
        {
            Email = "duplicate@test.local",
            Password = "TestPass1!",
            FirstName = "First",
            LastName = "User",
            Roles = new[] { "Cashier" }
        });

        // Try to create same email again
        var response = await client.PostAsJsonAsync("/api/users", new
        {
            Email = "duplicate@test.local",
            Password = "TestPass1!",
            FirstName = "Second",
            LastName = "User",
            Roles = new[] { "Cashier" }
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_WeakPassword_Returns400()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        var response = await client.PostAsJsonAsync("/api/users", new
        {
            Email = "weakpw@test.local",
            Password = "short",
            FirstName = "Weak",
            LastName = "Password",
            Roles = new[] { "Cashier" }
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Update_ExistingUser_Returns200()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        // Create a user to update
        var createResponse = await client.PostAsJsonAsync("/api/users", new
        {
            Email = "updateme@test.local",
            Password = "TestPass1!",
            FirstName = "Before",
            LastName = "Update",
            Roles = new[] { "Cashier" }
        });
        var created = await createResponse.Content.ReadFromJsonAsync<UserDto>(JsonOptions);

        var response = await client.PutAsJsonAsync($"/api/users/{created!.Id}", new
        {
            Email = "updateme@test.local",
            FirstName = "After",
            LastName = "Updated",
            IsActive = true,
            Roles = new[] { "Cashier" }
        });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var user = await response.Content.ReadFromJsonAsync<UserDto>(JsonOptions);
        user.Should().NotBeNull();
        user!.FirstName.Should().Be("After");
        user.LastName.Should().Be("Updated");
    }

    [Fact]
    public async Task Update_ChangeRoles_Returns200()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        // Create a user with Manager role
        var createResponse = await client.PostAsJsonAsync("/api/users", new
        {
            Email = "rolechange@test.local",
            Password = "TestPass1!",
            FirstName = "Role",
            LastName = "Change",
            Roles = new[] { "Manager" }
        });
        var created = await createResponse.Content.ReadFromJsonAsync<UserDto>(JsonOptions);

        // Update to Cashier role
        var response = await client.PutAsJsonAsync($"/api/users/{created!.Id}", new
        {
            Email = "rolechange@test.local",
            FirstName = "Role",
            LastName = "Change",
            IsActive = true,
            Roles = new[] { "Cashier" }
        });
        response.StatusCode.Should().Be(HttpStatusCode.OK);

        // Verify with GET
        var getResponse = await client.GetAsync($"/api/users/{created.Id}");
        var user = await getResponse.Content.ReadFromJsonAsync<UserDto>(JsonOptions);
        user!.Roles.Should().Contain("Cashier");
        user.Roles.Should().NotContain("Manager");
    }

    [Fact]
    public async Task Update_NonExistent_Returns404()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        var response = await client.PutAsJsonAsync("/api/users/nonexistent-id-12345", new
        {
            Email = "nobody@test.local",
            FirstName = "No",
            LastName = "One",
            IsActive = true,
            Roles = new[] { "Cashier" }
        });

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Delete_ExistingUser_Returns204()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        // Create a user to delete
        var createResponse = await client.PostAsJsonAsync("/api/users", new
        {
            Email = "deleteme@test.local",
            Password = "TestPass1!",
            FirstName = "Delete",
            LastName = "Me",
            Roles = new[] { "Cashier" }
        });
        var created = await createResponse.Content.ReadFromJsonAsync<UserDto>(JsonOptions);

        var response = await client.DeleteAsync($"/api/users/{created!.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // Verify soft-deleted: IsActive should be false
        var getResponse = await client.GetAsync($"/api/users/{created.Id}");
        var user = await getResponse.Content.ReadFromJsonAsync<UserDto>(JsonOptions);
        user!.IsActive.Should().BeFalse();
    }

    [Fact]
    public async Task Delete_NonExistent_Returns404()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        var response = await client.DeleteAsync("/api/users/nonexistent-id-12345");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetRoles_ReturnsAllRoles()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(client)).EnsureSuccessStatusCode();

        var response = await client.GetAsync("/api/users/roles");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var roles = await response.Content.ReadFromJsonAsync<List<string>>(JsonOptions);
        roles.Should().NotBeNull();
        roles.Should().Contain("GeneralManager");
        roles.Should().Contain("Manager");
        roles.Should().Contain("Driver");
        roles.Should().Contain("Cashier");
    }

    // ── Authorization Tests ─────────────────────────────────────────

    [Fact]
    public async Task GetAll_WhenUnauthenticated_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await client.GetAsync("/api/users");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task GetAll_AsDriver_Returns403()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "driver-users@test.local", "TestPass1!", "Test", "Driver", "Driver");

        var response = await client.GetAsync("/api/users");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetAll_AsCashier_Returns403()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "cashier-users@test.local", "TestPass1!", "Test", "Cashier", "Cashier");

        var response = await client.GetAsync("/api/users");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetAll_AsManager_Returns200()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "manager-users-view@test.local", "TestPass1!", "Test", "Manager", "Manager");

        var response = await client.GetAsync("/api/users");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Create_AsManager_Returns201()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "manager-users-create@test.local", "TestPass1!", "Test", "Manager", "Manager");

        var response = await client.PostAsJsonAsync("/api/users", new
        {
            Email = "created-by-manager@test.local",
            Password = "TestPass1!",
            FirstName = "Created",
            LastName = "ByManager",
            Roles = new[] { "Cashier" }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
    }

    [Fact]
    public async Task Delete_AsManager_Returns403()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "manager-users-delete@test.local", "TestPass1!", "Test", "Manager", "Manager");

        // Try to delete the admin user (Manager lacks Users.Delete)
        var adminClient = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(adminClient)).EnsureSuccessStatusCode();
        var listResponse = await adminClient.GetAsync("/api/users");
        var users = await listResponse.Content.ReadFromJsonAsync<List<UserDto>>(JsonOptions);
        var admin = users!.First(u => u.Email == "admin@delivery.local");

        var response = await client.DeleteAsync($"/api/users/{admin.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Create_AsDriver_Returns403()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "driver-users-create@test.local", "TestPass1!", "Test", "Driver", "Driver");

        var response = await client.PostAsJsonAsync("/api/users", new
        {
            Email = "created-by-driver@test.local",
            Password = "TestPass1!",
            FirstName = "No",
            LastName = "Access",
            Roles = new[] { "Cashier" }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Update_AsManager_Returns200()
    {
        // Create a target user first (as admin)
        var adminClient = AuthHelper.CreateClientWithCookies(_factory);
        (await AuthHelper.LoginAsAdminAsync(adminClient)).EnsureSuccessStatusCode();
        var createResponse = await adminClient.PostAsJsonAsync("/api/users", new
        {
            Email = "target-for-manager-edit@test.local",
            Password = "TestPass1!",
            FirstName = "Target",
            LastName = "User",
            Roles = new[] { "Cashier" }
        });
        var created = await createResponse.Content.ReadFromJsonAsync<UserDto>(JsonOptions);

        // Login as Manager and update
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "manager-users-edit@test.local", "TestPass1!", "Test", "Manager", "Manager");

        var response = await client.PutAsJsonAsync($"/api/users/{created!.Id}", new
        {
            Email = "target-for-manager-edit@test.local",
            FirstName = "Edited",
            LastName = "ByManager",
            IsActive = true,
            Roles = new[] { "Cashier" }
        });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    // ── DTO ─────────────────────────────────────────────────────────

    private class UserDto
    {
        public string Id { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<string> Roles { get; set; } = new();
    }
}

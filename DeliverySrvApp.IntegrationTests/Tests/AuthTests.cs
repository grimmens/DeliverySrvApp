using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DeliverySrvApp.IntegrationTests.Fixtures;
using DeliverySrvApp.IntegrationTests.Helpers;
using FluentAssertions;

namespace DeliverySrvApp.IntegrationTests.Tests;

public class AuthTests : IClassFixture<DeliveryApiFactory>
{
    private readonly DeliveryApiFactory _factory;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public AuthTests(DeliveryApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Login_WithValidCredentials_ReturnsUserInfo()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await AuthHelper.LoginAsAdminAsync(client);

        response.StatusCode.Should().Be(HttpStatusCode.OK);

        var user = await response.Content.ReadFromJsonAsync<UserInfoDto>(JsonOptions);
        user.Should().NotBeNull();
        user!.Id.Should().NotBeNullOrEmpty();
        user.Email.Should().Be("admin@delivery.local");
        user.FirstName.Should().NotBeNullOrEmpty();
        user.LastName.Should().NotBeNullOrEmpty();
        user.Roles.Should().Contain("GeneralManager");
        user.Permissions.Should().HaveCount(30);
    }

    [Fact]
    public async Task Login_WithInvalidEmail_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await AuthHelper.LoginAsync(client, "nonexistent@delivery.local", "Admin123!");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Login_WithInvalidPassword_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await AuthHelper.LoginAsync(client, AuthHelper.AdminEmail, "WrongPassword!");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Login_WithEmptyBody_Returns400Or401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await client.PostAsJsonAsync("/api/auth/login", new { Email = "", Password = "" });

        response.StatusCode.Should().BeOneOf(HttpStatusCode.BadRequest, HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Me_WhenAuthenticated_ReturnsCurrentUser()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        var loginResponse = await AuthHelper.LoginAsAdminAsync(client);
        loginResponse.EnsureSuccessStatusCode();

        var response = await client.GetAsync("/api/auth/me");

        response.StatusCode.Should().Be(HttpStatusCode.OK);

        var user = await response.Content.ReadFromJsonAsync<UserInfoDto>(JsonOptions);
        user.Should().NotBeNull();
        user!.Email.Should().Be("admin@delivery.local");
        user.Roles.Should().Contain("GeneralManager");
        user.Permissions.Should().HaveCount(30);
    }

    [Fact]
    public async Task Me_WhenNotAuthenticated_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await client.GetAsync("/api/auth/me");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Logout_WhenAuthenticated_Returns200()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        var loginResponse = await AuthHelper.LoginAsAdminAsync(client);
        loginResponse.EnsureSuccessStatusCode();

        var response = await client.PostAsync("/api/auth/logout", null);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Logout_WhenNotAuthenticated_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await client.PostAsync("/api/auth/logout", null);

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Me_AfterLogout_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);
        var loginResponse = await AuthHelper.LoginAsAdminAsync(client);
        loginResponse.EnsureSuccessStatusCode();

        var logoutResponse = await client.PostAsync("/api/auth/logout", null);
        logoutResponse.EnsureSuccessStatusCode();

        var response = await client.GetAsync("/api/auth/me");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    private class UserInfoDto
    {
        public string Id { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public List<string> Roles { get; set; } = new();
        public List<string> Permissions { get; set; } = new();
    }
}

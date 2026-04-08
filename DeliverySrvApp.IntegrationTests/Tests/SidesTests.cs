using System.Net;
using System.Net.Http.Json;
using DeliverySrvApp.ApiClient;
using DeliverySrvApp.ApiClient.Models;
using DeliverySrvApp.IntegrationTests.Fixtures;
using DeliverySrvApp.IntegrationTests.Helpers;
using FluentAssertions;

namespace DeliverySrvApp.IntegrationTests.Tests;

public class SidesTests : IClassFixture<DeliveryApiFactory>
{
    private readonly DeliveryApiFactory _factory;

    public SidesTests(DeliveryApiFactory factory)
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
    public async Task GetAll_AsAuthorized_ReturnsList()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var sides = await api.Api.Sides.GetAsync();

        sides.Should().NotBeNull();
    }

    [Fact]
    public async Task Create_AsAuthorized_Returns201WithSide()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Sides.PostAsync(new CreateSideRequest
        {
            Name = "Test Side",
            Description = "A test side dish",
            Price = 3.50,
            IsAvailable = true
        });

        created.Should().NotBeNull();
        created!.Id.Should().BeGreaterThan(0);
        created.Name.Should().Be("Test Side");
        created.Description.Should().Be("A test side dish");
        created.Price.Should().Be(3.50);
        created.IsAvailable.Should().BeTrue();
    }

    [Fact]
    public async Task GetById_ExistingSide_Returns200()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Sides.PostAsync(new CreateSideRequest
        {
            Name = "GetById Side",
            Description = "Desc",
            Price = 2.00,
            IsAvailable = true
        });

        var fetched = await api.Api.Sides[created!.Id!.Value].GetAsync();

        fetched.Should().NotBeNull();
        fetched!.Name.Should().Be("GetById Side");
        fetched.Description.Should().Be("Desc");
        fetched.Price.Should().Be(2.00);
    }

    [Fact]
    public async Task GetById_NonExistent_Returns404()
    {
        var (client, _) = await CreateAuthenticatedClientAsync();

        var response = await client.GetAsync("/api/sides/99999");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Update_ExistingSide_Returns204()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Sides.PostAsync(new CreateSideRequest
        {
            Name = "Before Update",
            Description = "Old desc",
            Price = 1.00,
            IsAvailable = true
        });

        await api.Api.Sides[created!.Id!.Value].PutAsync(new CreateSideRequest
        {
            Name = "After Update",
            Description = "New desc",
            Price = 4.00,
            IsAvailable = false
        });

        var fetched = await api.Api.Sides[created.Id!.Value].GetAsync();

        fetched.Should().NotBeNull();
        fetched!.Name.Should().Be("After Update");
        fetched.Description.Should().Be("New desc");
        fetched.Price.Should().Be(4.00);
        fetched.IsAvailable.Should().BeFalse();
    }

    [Fact]
    public async Task Delete_ExistingSide_Returns204()
    {
        var (client, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Sides.PostAsync(new CreateSideRequest
        {
            Name = "To Delete Side",
            Description = "Will be deleted",
            Price = 1.00,
            IsAvailable = true
        });

        await api.Api.Sides[created!.Id!.Value].DeleteAsync();

        var response = await client.GetAsync($"/api/sides/{created.Id}");
        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_WhenUnauthenticated_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await client.PostAsJsonAsync("/api/sides", new
        {
            Name = "Unauthorized Side",
            Description = "Desc",
            Price = 1.00,
            IsAvailable = true
        });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Create_AsCashier_Returns403()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "cashier-side-create@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await client.PostAsJsonAsync("/api/sides", new
        {
            Name = "Cashier Side",
            Description = "Desc",
            Price = 1.00,
            IsAvailable = true
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetAll_AsCashier_Returns200()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "cashier-side-view@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await client.GetAsync("/api/sides");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Delete_AsDriver_Returns403()
    {
        var adminClient = AuthHelper.CreateClientWithCookies(_factory);
        await AuthHelper.LoginAsAdminAsync(adminClient);
        var createResponse = await adminClient.PostAsJsonAsync("/api/sides", new
        {
            Name = "Driver Delete Side",
            Description = "Desc",
            Price = 1.00,
            IsAvailable = true
        });
        createResponse.EnsureSuccessStatusCode();
        var created = await createResponse.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
        var id = created.GetProperty("id").GetInt32();

        var driverClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "driver-side-del@test.local", "Test123!", "Driver", "User", "Driver");

        var response = await driverClient.DeleteAsync($"/api/sides/{id}");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }
}

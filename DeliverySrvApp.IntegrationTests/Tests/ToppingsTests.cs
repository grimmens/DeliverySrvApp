using System.Net;
using System.Net.Http.Json;
using DeliverySrvApp.ApiClient;
using DeliverySrvApp.ApiClient.Models;
using DeliverySrvApp.IntegrationTests.Fixtures;
using DeliverySrvApp.IntegrationTests.Helpers;
using FluentAssertions;

namespace DeliverySrvApp.IntegrationTests.Tests;

public class ToppingsTests : IClassFixture<DeliveryApiFactory>
{
    private readonly DeliveryApiFactory _factory;

    public ToppingsTests(DeliveryApiFactory factory)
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

        var toppings = await api.Api.Toppings.GetAsync();

        toppings.Should().NotBeNull();
    }

    [Fact]
    public async Task Create_AsAuthorized_Returns201WithTopping()
    {
        var (client, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Toppings.PostAsync(new CreateToppingRequest
        {
            Name = "Test Topping",
            Price = 1.50,
            IsAvailable = true
        });

        created.Should().NotBeNull();
        created!.Id.Should().BeGreaterThan(0);
        created.Name.Should().Be("Test Topping");
        created.Price.Should().Be(1.50);
        created.IsAvailable.Should().BeTrue();
    }

    [Fact]
    public async Task GetById_ExistingTopping_Returns200()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Toppings.PostAsync(new CreateToppingRequest
        {
            Name = "GetById Topping",
            Price = 2.00,
            IsAvailable = true
        });

        var fetched = await api.Api.Toppings[created!.Id!.Value].GetAsync();

        fetched.Should().NotBeNull();
        fetched!.Name.Should().Be("GetById Topping");
        fetched.Price.Should().Be(2.00);
    }

    [Fact]
    public async Task GetById_NonExistent_Returns404()
    {
        var (client, _) = await CreateAuthenticatedClientAsync();

        var response = await client.GetAsync("/api/toppings/99999");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Update_ExistingTopping_Returns204()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Toppings.PostAsync(new CreateToppingRequest
        {
            Name = "Before Update",
            Price = 1.00,
            IsAvailable = true
        });

        await api.Api.Toppings[created!.Id!.Value].PutAsync(new CreateToppingRequest
        {
            Name = "After Update",
            Price = 3.00,
            IsAvailable = false
        });

        var fetched = await api.Api.Toppings[created.Id!.Value].GetAsync();

        fetched.Should().NotBeNull();
        fetched!.Name.Should().Be("After Update");
        fetched.Price.Should().Be(3.00);
        fetched.IsAvailable.Should().BeFalse();
    }

    [Fact]
    public async Task Delete_ExistingTopping_Returns204()
    {
        var (client, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Toppings.PostAsync(new CreateToppingRequest
        {
            Name = "To Delete",
            Price = 1.00,
            IsAvailable = true
        });

        await api.Api.Toppings[created!.Id!.Value].DeleteAsync();

        var response = await client.GetAsync($"/api/toppings/{created.Id}");
        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_WhenUnauthenticated_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await client.PostAsJsonAsync("/api/toppings", new
        {
            Name = "Unauthorized Topping",
            Price = 1.00,
            IsAvailable = true
        });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Create_AsCashier_Returns403()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "cashier-topping-create@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await client.PostAsJsonAsync("/api/toppings", new
        {
            Name = "Cashier Topping",
            Price = 1.00,
            IsAvailable = true
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetAll_AsCashier_Returns200()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "cashier-topping-view@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await client.GetAsync("/api/toppings");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Delete_AsDriver_Returns403()
    {
        // First create a topping as admin
        var adminClient = AuthHelper.CreateClientWithCookies(_factory);
        await AuthHelper.LoginAsAdminAsync(adminClient);
        var createResponse = await adminClient.PostAsJsonAsync("/api/toppings", new
        {
            Name = "Driver Delete Topping",
            Price = 1.00,
            IsAvailable = true
        });
        createResponse.EnsureSuccessStatusCode();
        var created = await createResponse.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
        var id = created.GetProperty("id").GetInt32();

        var driverClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "driver-topping-del@test.local", "Test123!", "Driver", "User", "Driver");

        var response = await driverClient.DeleteAsync($"/api/toppings/{id}");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }
}

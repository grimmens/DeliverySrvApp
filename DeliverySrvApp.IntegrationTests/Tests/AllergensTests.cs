using System.Net;
using System.Net.Http.Json;
using DeliverySrvApp.ApiClient;
using DeliverySrvApp.ApiClient.Models;
using DeliverySrvApp.IntegrationTests.Fixtures;
using DeliverySrvApp.IntegrationTests.Helpers;
using FluentAssertions;

namespace DeliverySrvApp.IntegrationTests.Tests;

public class AllergensTests : IClassFixture<DeliveryApiFactory>
{
    private readonly DeliveryApiFactory _factory;

    public AllergensTests(DeliveryApiFactory factory)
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

        var allergens = await api.Api.Allergens.GetAsync();

        allergens.Should().NotBeNull();
    }

    [Fact]
    public async Task Create_AsAuthorized_Returns201WithAllergen()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Allergens.PostAsync(new CreateAllergenRequest
        {
            Name = "Test Allergen",
            Icon = "🥜"
        });

        created.Should().NotBeNull();
        created!.Id.Should().BeGreaterThan(0);
        created.Name.Should().Be("Test Allergen");
        created.Icon.Should().Be("🥜");
    }

    [Fact]
    public async Task GetById_ExistingAllergen_Returns200()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Allergens.PostAsync(new CreateAllergenRequest
        {
            Name = "GetById Allergen",
            Icon = "🌾"
        });

        var fetched = await api.Api.Allergens[created!.Id!.Value].GetAsync();

        fetched.Should().NotBeNull();
        fetched!.Name.Should().Be("GetById Allergen");
        fetched.Icon.Should().Be("🌾");
    }

    [Fact]
    public async Task GetById_NonExistent_Returns404()
    {
        var (client, _) = await CreateAuthenticatedClientAsync();

        var response = await client.GetAsync("/api/allergens/99999");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Update_ExistingAllergen_Returns204()
    {
        var (_, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Allergens.PostAsync(new CreateAllergenRequest
        {
            Name = "Before Update",
            Icon = "🥛"
        });

        await api.Api.Allergens[created!.Id!.Value].PutAsync(new CreateAllergenRequest
        {
            Name = "After Update",
            Icon = "🥚"
        });

        var fetched = await api.Api.Allergens[created.Id!.Value].GetAsync();

        fetched.Should().NotBeNull();
        fetched!.Name.Should().Be("After Update");
        fetched.Icon.Should().Be("🥚");
    }

    [Fact]
    public async Task Delete_ExistingAllergen_Returns204()
    {
        var (client, api) = await CreateAuthenticatedClientAsync();

        var created = await api.Api.Allergens.PostAsync(new CreateAllergenRequest
        {
            Name = "To Delete Allergen",
            Icon = "🐟"
        });

        await api.Api.Allergens[created!.Id!.Value].DeleteAsync();

        var response = await client.GetAsync($"/api/allergens/{created.Id}");
        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_WhenUnauthenticated_Returns401()
    {
        var client = AuthHelper.CreateClientWithCookies(_factory);

        var response = await client.PostAsJsonAsync("/api/allergens", new
        {
            Name = "Unauthorized Allergen",
            Icon = "🥜"
        });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Create_AsCashier_Returns403()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "cashier-allergen-create@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await client.PostAsJsonAsync("/api/allergens", new
        {
            Name = "Cashier Allergen",
            Icon = "🥜"
        });

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetAll_AsCashier_Returns200()
    {
        var client = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "cashier-allergen-view@test.local", "Test123!", "Cashier", "User", "Cashier");

        var response = await client.GetAsync("/api/allergens");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Delete_AsDriver_Returns403()
    {
        var adminClient = AuthHelper.CreateClientWithCookies(_factory);
        await AuthHelper.LoginAsAdminAsync(adminClient);
        var createResponse = await adminClient.PostAsJsonAsync("/api/allergens", new
        {
            Name = "Driver Delete Allergen",
            Icon = "🐟"
        });
        createResponse.EnsureSuccessStatusCode();
        var created = await createResponse.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
        var id = created.GetProperty("id").GetInt32();

        var driverClient = await AuthHelper.CreateAndLoginUserAsync(
            _factory, "driver-allergen-del@test.local", "Test123!", "Driver", "User", "Driver");

        var response = await driverClient.DeleteAsync($"/api/allergens/{id}");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }
}

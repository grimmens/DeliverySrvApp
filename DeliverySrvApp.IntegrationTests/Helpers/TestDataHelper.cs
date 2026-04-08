using System.Net.Http.Json;
using System.Text.Json;

namespace DeliverySrvApp.IntegrationTests.Helpers;

public static class TestDataHelper
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public static async Task<JsonElement> CreateMenuItemAsync(HttpClient client, string? name = null)
    {
        var response = await client.PostAsJsonAsync("/api/menuitems", new
        {
            Name = name ?? $"Test Item {Guid.NewGuid():N}",
            Description = "Test menu item",
            BasePrice = 9.99m,
            Category = "Test",
            IsAvailable = true
        });
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<JsonElement>(json, JsonOptions);
    }

    public static async Task<JsonElement> CreateToppingAsync(HttpClient client, string? name = null)
    {
        var response = await client.PostAsJsonAsync("/api/toppings", new
        {
            Name = name ?? $"Test Topping {Guid.NewGuid():N}",
            Price = 1.50m,
            IsAvailable = true
        });
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<JsonElement>(json, JsonOptions);
    }

    public static async Task<JsonElement> CreateSideAsync(HttpClient client, string? name = null)
    {
        var response = await client.PostAsJsonAsync("/api/sides", new
        {
            Name = name ?? $"Test Side {Guid.NewGuid():N}",
            Description = "Test side dish",
            Price = 3.99m,
            IsAvailable = true
        });
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<JsonElement>(json, JsonOptions);
    }

    public static async Task<JsonElement> CreateAllergenAsync(HttpClient client, string? name = null)
    {
        var response = await client.PostAsJsonAsync("/api/allergens", new
        {
            Name = name ?? $"Test Allergen {Guid.NewGuid():N}",
            Icon = "🥜",
            IsAvailable = true
        });
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<JsonElement>(json, JsonOptions);
    }

    public static async Task<JsonElement> CreateOrderAsync(HttpClient client, int menuItemId)
    {
        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            CustomerName = "Test Customer",
            CustomerPhone = "+1234567890",
            CustomerAddress = "123 Test St",
            Notes = "Integration test order",
            OrderType = "Delivery",
            DeliveryFee = 5.00m,
            TaxAmount = 1.50m,
            LineItems = new[]
            {
                new
                {
                    MenuItemId = menuItemId,
                    Quantity = 1,
                    SpecialInstructions = "No onions"
                }
            }
        });
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<JsonElement>(json, JsonOptions);
    }
}

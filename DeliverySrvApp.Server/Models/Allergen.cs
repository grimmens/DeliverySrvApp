using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class Allergen
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Icon { get; set; }

    [JsonIgnore]
    public List<MenuItemAllergen> MenuItemAllergens { get; set; } = [];
}

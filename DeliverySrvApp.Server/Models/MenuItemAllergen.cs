using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class MenuItemAllergen
{
    public int MenuItemId { get; set; }
    [JsonIgnore]
    public MenuItem MenuItem { get; set; } = null!;

    public int AllergenId { get; set; }
    [JsonIgnore]
    public Allergen Allergen { get; set; } = null!;
}

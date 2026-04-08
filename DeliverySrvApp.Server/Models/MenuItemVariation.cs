using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class MenuItemVariation
{
    public int Id { get; set; }
    public int MenuItemId { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal PriceAdjustment { get; set; }
    public bool IsAvailable { get; set; } = true;

    [JsonIgnore]
    public MenuItem MenuItem { get; set; } = null!;
}

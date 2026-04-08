using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class Side
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public bool IsAvailable { get; set; } = true;

    [JsonIgnore]
    public List<MenuItemSide> MenuItemSides { get; set; } = [];
}

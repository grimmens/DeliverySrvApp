using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class MenuItemTopping
{
    public int MenuItemId { get; set; }
    [JsonIgnore]
    public MenuItem MenuItem { get; set; } = null!;

    public int ToppingId { get; set; }
    [JsonIgnore]
    public Topping Topping { get; set; } = null!;
}

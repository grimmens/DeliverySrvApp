using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class Topping
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public bool IsAvailable { get; set; } = true;

    [JsonIgnore]
    public List<MenuItemTopping> MenuItemToppings { get; set; } = [];
}

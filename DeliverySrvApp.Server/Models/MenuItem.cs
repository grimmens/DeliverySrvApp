namespace DeliverySrvApp.Server.Models;

public class MenuItem
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal BasePrice { get; set; }
    public string? Category { get; set; }
    public bool IsAvailable { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<MenuItemVariation> Variations { get; set; } = [];
    public List<MenuItemTopping> MenuItemToppings { get; set; } = [];
    public List<MenuItemSide> MenuItemSides { get; set; } = [];
    public List<MenuItemAllergen> MenuItemAllergens { get; set; } = [];
}

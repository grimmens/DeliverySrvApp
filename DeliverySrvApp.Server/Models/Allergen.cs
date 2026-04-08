namespace DeliverySrvApp.Server.Models;

public class Allergen
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Icon { get; set; }

    public List<MenuItemAllergen> MenuItemAllergens { get; set; } = [];
}

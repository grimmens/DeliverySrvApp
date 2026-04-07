namespace DeliverySrvApp.Server.Models;

public class MenuItemTopping
{
    public int MenuItemId { get; set; }
    public MenuItem MenuItem { get; set; } = null!;

    public int ToppingId { get; set; }
    public Topping Topping { get; set; } = null!;
}

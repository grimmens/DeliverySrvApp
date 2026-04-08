namespace DeliverySrvApp.Server.Models;

public class MenuItemSide
{
    public int MenuItemId { get; set; }
    public MenuItem MenuItem { get; set; } = null!;

    public int SideId { get; set; }
    public Side Side { get; set; } = null!;
}

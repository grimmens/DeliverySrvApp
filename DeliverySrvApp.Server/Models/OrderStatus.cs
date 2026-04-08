namespace DeliverySrvApp.Server.Models;

public class OrderStatus
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int SortOrder { get; set; }
    public bool IsTerminal { get; set; } = false;
    public string? Color { get; set; }
}

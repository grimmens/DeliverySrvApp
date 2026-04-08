using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class MenuItemSide
{
    public int MenuItemId { get; set; }
    [JsonIgnore]
    public MenuItem MenuItem { get; set; } = null!;

    public int SideId { get; set; }
    [JsonIgnore]
    public Side Side { get; set; } = null!;
}

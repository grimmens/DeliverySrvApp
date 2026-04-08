using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class OrderStatusHistory
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    [JsonIgnore]
    public Order Order { get; set; } = null!;
    public int OrderStatusId { get; set; }
    [JsonIgnore]
    public OrderStatus OrderStatus { get; set; } = null!;
    // FK to ApplicationUser.Id (AspNetUsers)
    public string? ChangedByUserId { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

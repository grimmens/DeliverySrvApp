using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class OrderStatusTransition
{
    public int Id { get; set; }
    public int FromStatusId { get; set; }
    [JsonIgnore]
    public OrderStatus FromStatus { get; set; } = null!;
    public int ToStatusId { get; set; }
    [JsonIgnore]
    public OrderStatus ToStatus { get; set; } = null!;
    public string? RequiredRole { get; set; }
}

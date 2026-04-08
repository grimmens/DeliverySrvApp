using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class OrderAuditLog
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    [JsonIgnore]
    public Order Order { get; set; } = null!;
    public string Action { get; set; } = string.Empty;
    // FK to ApplicationUser.Id (AspNetUsers)
    public string? PerformedByUserId { get; set; }
    public string? Details { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

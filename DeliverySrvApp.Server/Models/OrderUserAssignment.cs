using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class OrderUserAssignment
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    [JsonIgnore]
    public Order Order { get; set; } = null!;
    // FK to ApplicationUser.Id (AspNetUsers)
    public string UserId { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UnassignedAt { get; set; }
    public bool IsActive { get; set; } = true;
}

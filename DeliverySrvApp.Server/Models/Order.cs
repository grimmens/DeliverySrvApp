namespace DeliverySrvApp.Server.Models;

public class Order
{
    public int Id { get; set; }
    public string? CustomerName { get; set; }
    public string? CustomerPhone { get; set; }
    public string? CustomerAddress { get; set; }
    public string? Notes { get; set; }
    public decimal SubTotal { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal DeliveryFee { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal DiscountTotal { get; set; }
    public string OrderType { get; set; } = string.Empty;
    public int CurrentStatusId { get; set; }
    public OrderStatus CurrentStatus { get; set; } = null!;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<OrderLineItem> LineItems { get; set; } = [];
    public List<OrderStatusHistory> StatusHistory { get; set; } = [];
    public List<OrderUserAssignment> UserAssignments { get; set; } = [];
    public List<OrderAuditLog> AuditLogs { get; set; } = [];
}

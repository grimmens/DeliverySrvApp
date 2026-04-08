using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class OrderLineItemDiscount
{
    public int Id { get; set; }
    public int OrderLineItemId { get; set; }
    [JsonIgnore]
    public OrderLineItem OrderLineItem { get; set; } = null!;
    public string DiscountType { get; set; } = string.Empty;
    public decimal DiscountValue { get; set; }
    public string? Reason { get; set; }
}

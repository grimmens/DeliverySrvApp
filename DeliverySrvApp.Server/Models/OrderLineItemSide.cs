using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class OrderLineItemSide
{
    public int Id { get; set; }
    public int OrderLineItemId { get; set; }
    [JsonIgnore]
    public OrderLineItem OrderLineItem { get; set; } = null!;
    public int SideId { get; set; }
    [JsonIgnore]
    public Side Side { get; set; } = null!;
    public decimal Price { get; set; }
    public int Quantity { get; set; } = 1;
}

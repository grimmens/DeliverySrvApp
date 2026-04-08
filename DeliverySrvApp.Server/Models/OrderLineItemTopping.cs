using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class OrderLineItemTopping
{
    public int Id { get; set; }
    public int OrderLineItemId { get; set; }
    [JsonIgnore]
    public OrderLineItem OrderLineItem { get; set; } = null!;
    public int ToppingId { get; set; }
    [JsonIgnore]
    public Topping Topping { get; set; } = null!;
    public decimal Price { get; set; }
    public bool IsExtra { get; set; } = false;
}

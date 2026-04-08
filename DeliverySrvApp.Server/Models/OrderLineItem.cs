using System.Text.Json.Serialization;

namespace DeliverySrvApp.Server.Models;

public class OrderLineItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    [JsonIgnore]
    public Order Order { get; set; } = null!;
    public int MenuItemId { get; set; }
    [JsonIgnore]
    public MenuItem MenuItem { get; set; } = null!;
    public int? MenuItemVariationId { get; set; }
    public MenuItemVariation? Variation { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }
    public string? SpecialInstructions { get; set; }

    public List<OrderLineItemSide> Sides { get; set; } = [];
    public List<OrderLineItemTopping> Toppings { get; set; } = [];
    public List<OrderLineItemDiscount> Discounts { get; set; } = [];
}

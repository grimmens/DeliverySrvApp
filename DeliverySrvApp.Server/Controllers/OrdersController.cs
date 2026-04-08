using DeliverySrvApp.Server.Data;
using DeliverySrvApp.Server.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Controllers;

// --- DTOs ---

public record CreateOrderRequest
{
    public string? CustomerName { get; init; }
    public string? CustomerPhone { get; init; }
    public string? CustomerAddress { get; init; }
    public string? Notes { get; init; }
    public string OrderType { get; init; } = string.Empty;
    public decimal DeliveryFee { get; init; }
    public decimal TaxAmount { get; init; }
    public List<CreateOrderLineItemRequest> LineItems { get; init; } = [];
}

public record CreateOrderLineItemRequest
{
    public int MenuItemId { get; init; }
    public int? VariationId { get; init; }
    public int Quantity { get; init; } = 1;
    public string? SpecialInstructions { get; init; }
    public List<OrderLineItemSideRequest>? Sides { get; init; }
    public List<int>? ToppingIds { get; init; }
    public List<CreateLineItemDiscountRequest>? Discounts { get; init; }
}

public record OrderLineItemSideRequest
{
    public int SideId { get; init; }
    public int Quantity { get; init; } = 1;
}

public record CreateLineItemDiscountRequest
{
    public string DiscountType { get; init; } = string.Empty;
    public decimal DiscountValue { get; init; }
    public string? Reason { get; init; }
}

public record UpdateOrderRequest
{
    public string? CustomerName { get; init; }
    public string? CustomerPhone { get; init; }
    public string? CustomerAddress { get; init; }
    public string? Notes { get; init; }
    public string OrderType { get; init; } = string.Empty;
    public decimal DeliveryFee { get; init; }
    public decimal TaxAmount { get; init; }
    public List<CreateOrderLineItemRequest> LineItems { get; init; } = [];
}

public record UpdateStatusRequest
{
    public int StatusId { get; init; }
    public string? Notes { get; init; }
}

public record AssignUserRequest
{
    public string UserId { get; init; } = string.Empty;
    public string Role { get; init; } = string.Empty;
}

public record ApplyDiscountRequest
{
    public string DiscountType { get; init; } = string.Empty;
    public decimal DiscountValue { get; init; }
    public string? Reason { get; init; }
}

public record OrderSummaryResponse
{
    public int Id { get; init; }
    public string? CustomerName { get; init; }
    public string? CustomerPhone { get; init; }
    public string OrderType { get; init; } = string.Empty;
    public decimal TotalAmount { get; init; }
    public string? CurrentStatus { get; init; }
    public string? CurrentStatusColor { get; init; }
    public int CurrentStatusId { get; init; }
    public int LineItemCount { get; init; }
    public DateTime CreatedAt { get; init; }
    public DateTime UpdatedAt { get; init; }
}

// --- Controller ---

[ApiController]
[Route("api/orders")]
public class OrdersController(ApplicationDbContext db) : ControllerBase
{
    // GET /api/orders
    [HttpGet]
    [Authorize(Policy = "Orders.View")]
    [ProducesResponseType(typeof(List<OrderSummaryResponse>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<ActionResult<List<OrderSummaryResponse>>> GetAll(
        [FromQuery] int? status,
        [FromQuery] string? orderType,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to)
    {
        var query = db.Orders
            .Include(o => o.CurrentStatus)
            .Include(o => o.LineItems)
            .AsQueryable();

        if (status.HasValue)
            query = query.Where(o => o.CurrentStatusId == status.Value);

        if (!string.IsNullOrEmpty(orderType))
            query = query.Where(o => o.OrderType == orderType);

        if (from.HasValue)
            query = query.Where(o => o.CreatedAt >= from.Value);

        if (to.HasValue)
            query = query.Where(o => o.CreatedAt <= to.Value);

        var orders = await query
            .OrderByDescending(o => o.CreatedAt)
            .Select(o => new OrderSummaryResponse
            {
                Id = o.Id,
                CustomerName = o.CustomerName,
                CustomerPhone = o.CustomerPhone,
                OrderType = o.OrderType,
                TotalAmount = o.TotalAmount,
                CurrentStatus = o.CurrentStatus.Name,
                CurrentStatusColor = o.CurrentStatus.Color,
                CurrentStatusId = o.CurrentStatusId,
                LineItemCount = o.LineItems.Count,
                CreatedAt = o.CreatedAt,
                UpdatedAt = o.UpdatedAt
            })
            .ToListAsync();

        return Ok(orders);
    }

    // GET /api/orders/{id}
    [HttpGet("{id}")]
    [Authorize(Policy = "Orders.View")]
    [ProducesResponseType(typeof(Order), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<ActionResult<Order>> Get(int id)
    {
        var order = await db.Orders
            .Include(o => o.CurrentStatus)
            .Include(o => o.LineItems).ThenInclude(li => li.MenuItem)
            .Include(o => o.LineItems).ThenInclude(li => li.Variation)
            .Include(o => o.LineItems).ThenInclude(li => li.Sides).ThenInclude(s => s.Side)
            .Include(o => o.LineItems).ThenInclude(li => li.Toppings).ThenInclude(t => t.Topping)
            .Include(o => o.LineItems).ThenInclude(li => li.Discounts)
            .Include(o => o.StatusHistory).ThenInclude(sh => sh.OrderStatus)
            .Include(o => o.UserAssignments)
            .Include(o => o.AuditLogs)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        return Ok(order);
    }

    // GET /api/orders/{id}/history
    [HttpGet("{id}/history")]
    [Authorize(Policy = "Orders.View")]
    [ProducesResponseType(typeof(List<OrderAuditLog>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<ActionResult<List<OrderAuditLog>>> GetHistory(int id)
    {
        var orderExists = await db.Orders.AnyAsync(o => o.Id == id);
        if (!orderExists)
            return NotFound();

        var logs = await db.OrderAuditLogs
            .Where(l => l.OrderId == id)
            .OrderByDescending(l => l.CreatedAt)
            .ToListAsync();

        return Ok(logs);
    }

    // POST /api/orders
    [HttpPost]
    [Authorize(Policy = "Orders.Create")]
    [ProducesResponseType(typeof(Order), 201)]
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<ActionResult<Order>> Create(CreateOrderRequest request)
    {
        if (request.LineItems.Count == 0)
            return BadRequest("Order must have at least one line item.");

        // Look up the Pending status
        var pendingStatus = await db.OrderStatuses
            .FirstOrDefaultAsync(s => s.Name == "Pending");

        if (pendingStatus is null)
            return BadRequest("Pending order status not found. Ensure the database is seeded.");

        // Collect all referenced IDs for batch lookup
        var menuItemIds = request.LineItems.Select(li => li.MenuItemId).Distinct().ToList();
        var variationIds = request.LineItems
            .Where(li => li.VariationId.HasValue)
            .Select(li => li.VariationId!.Value)
            .Distinct().ToList();
        var sideIds = request.LineItems
            .Where(li => li.Sides != null)
            .SelectMany(li => li.Sides!)
            .Select(s => s.SideId)
            .Distinct().ToList();
        var toppingIds = request.LineItems
            .Where(li => li.ToppingIds != null)
            .SelectMany(li => li.ToppingIds!)
            .Distinct().ToList();

        var menuItems = await db.MenuItems
            .Where(mi => menuItemIds.Contains(mi.Id))
            .ToDictionaryAsync(mi => mi.Id);

        var variations = await db.MenuItemVariations
            .Where(v => variationIds.Contains(v.Id))
            .ToDictionaryAsync(v => v.Id);

        var sides = await db.Sides
            .Where(s => sideIds.Contains(s.Id))
            .ToDictionaryAsync(s => s.Id);

        var toppings = await db.Toppings
            .Where(t => toppingIds.Contains(t.Id))
            .ToDictionaryAsync(t => t.Id);

        // Build order
        var order = new Order
        {
            CustomerName = request.CustomerName,
            CustomerPhone = request.CustomerPhone,
            CustomerAddress = request.CustomerAddress,
            Notes = request.Notes,
            OrderType = request.OrderType,
            DeliveryFee = request.DeliveryFee,
            TaxAmount = request.TaxAmount,
            CurrentStatusId = pendingStatus.Id
        };

        decimal subTotal = 0;
        decimal discountTotal = 0;

        foreach (var liReq in request.LineItems)
        {
            if (!menuItems.TryGetValue(liReq.MenuItemId, out var menuItem))
                return BadRequest($"Menu item {liReq.MenuItemId} not found.");

            var unitPrice = menuItem.BasePrice;

            if (liReq.VariationId.HasValue)
            {
                if (!variations.TryGetValue(liReq.VariationId.Value, out var variation))
                    return BadRequest($"Variation {liReq.VariationId.Value} not found.");
                unitPrice += variation.PriceAdjustment;
            }

            var lineItem = new OrderLineItem
            {
                MenuItemId = liReq.MenuItemId,
                MenuItemVariationId = liReq.VariationId,
                Quantity = liReq.Quantity,
                UnitPrice = unitPrice,
                SpecialInstructions = liReq.SpecialInstructions
            };

            decimal sidesTotal = 0;
            if (liReq.Sides != null)
            {
                foreach (var sideReq in liReq.Sides)
                {
                    if (!sides.TryGetValue(sideReq.SideId, out var side))
                        return BadRequest($"Side {sideReq.SideId} not found.");

                    lineItem.Sides.Add(new OrderLineItemSide
                    {
                        SideId = sideReq.SideId,
                        Price = side.Price,
                        Quantity = sideReq.Quantity
                    });
                    sidesTotal += side.Price * sideReq.Quantity;
                }
            }

            decimal toppingsTotal = 0;
            if (liReq.ToppingIds != null)
            {
                foreach (var toppingId in liReq.ToppingIds)
                {
                    if (!toppings.TryGetValue(toppingId, out var topping))
                        return BadRequest($"Topping {toppingId} not found.");

                    lineItem.Toppings.Add(new OrderLineItemTopping
                    {
                        ToppingId = toppingId,
                        Price = topping.Price
                    });
                    toppingsTotal += topping.Price;
                }
            }

            decimal lineDiscount = 0;
            if (liReq.Discounts != null)
            {
                foreach (var discReq in liReq.Discounts)
                {
                    lineItem.Discounts.Add(new OrderLineItemDiscount
                    {
                        DiscountType = discReq.DiscountType,
                        DiscountValue = discReq.DiscountValue,
                        Reason = discReq.Reason
                    });
                    lineDiscount += discReq.DiscountValue;
                }
            }

            lineItem.LineTotal = (unitPrice * liReq.Quantity) + sidesTotal + toppingsTotal - lineDiscount;
            subTotal += lineItem.LineTotal;
            discountTotal += lineDiscount;

            order.LineItems.Add(lineItem);
        }

        order.SubTotal = subTotal;
        order.DiscountTotal = discountTotal;
        order.TotalAmount = subTotal + request.TaxAmount + request.DeliveryFee;

        // Initial status history entry
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        order.StatusHistory.Add(new OrderStatusHistory
        {
            OrderStatusId = pendingStatus.Id,
            ChangedByUserId = userId,
            Notes = "Order created"
        });

        db.Orders.Add(order);
        await db.SaveChangesAsync();

        // Audit log
        db.OrderAuditLogs.Add(new OrderAuditLog
        {
            OrderId = order.Id,
            Action = "Created",
            PerformedByUserId = userId,
            Details = $"Order created with {request.LineItems.Count} line items"
        });
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new { id = order.Id }, order);
    }

    // PUT /api/orders/{id}
    [HttpPut("{id}")]
    [Authorize(Policy = "Orders.Edit")]
    [ProducesResponseType(typeof(Order), 200)]
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<ActionResult<Order>> Update(int id, UpdateOrderRequest request)
    {
        var order = await db.Orders
            .Include(o => o.CurrentStatus)
            .Include(o => o.LineItems).ThenInclude(li => li.Sides)
            .Include(o => o.LineItems).ThenInclude(li => li.Toppings)
            .Include(o => o.LineItems).ThenInclude(li => li.Discounts)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        if (order.CurrentStatus.IsTerminal)
            return BadRequest("Cannot edit a completed/cancelled order.");

        if (request.LineItems.Count == 0)
            return BadRequest("Order must have at least one line item.");

        // Remove existing line items (cascade deletes sides/toppings/discounts)
        db.OrderLineItems.RemoveRange(order.LineItems);

        // Batch lookup referenced entities
        var menuItemIds = request.LineItems.Select(li => li.MenuItemId).Distinct().ToList();
        var variationIds = request.LineItems
            .Where(li => li.VariationId.HasValue)
            .Select(li => li.VariationId!.Value)
            .Distinct().ToList();
        var sideIds = request.LineItems
            .Where(li => li.Sides != null)
            .SelectMany(li => li.Sides!)
            .Select(s => s.SideId)
            .Distinct().ToList();
        var toppingIds = request.LineItems
            .Where(li => li.ToppingIds != null)
            .SelectMany(li => li.ToppingIds!)
            .Distinct().ToList();

        var menuItems = await db.MenuItems
            .Where(mi => menuItemIds.Contains(mi.Id))
            .ToDictionaryAsync(mi => mi.Id);

        var variations = await db.MenuItemVariations
            .Where(v => variationIds.Contains(v.Id))
            .ToDictionaryAsync(v => v.Id);

        var sides = await db.Sides
            .Where(s => sideIds.Contains(s.Id))
            .ToDictionaryAsync(s => s.Id);

        var toppings = await db.Toppings
            .Where(t => toppingIds.Contains(t.Id))
            .ToDictionaryAsync(t => t.Id);

        // Rebuild line items
        decimal subTotal = 0;
        decimal discountTotal = 0;

        order.LineItems.Clear();

        foreach (var liReq in request.LineItems)
        {
            if (!menuItems.TryGetValue(liReq.MenuItemId, out var menuItem))
                return BadRequest($"Menu item {liReq.MenuItemId} not found.");

            var unitPrice = menuItem.BasePrice;

            if (liReq.VariationId.HasValue)
            {
                if (!variations.TryGetValue(liReq.VariationId.Value, out var variation))
                    return BadRequest($"Variation {liReq.VariationId.Value} not found.");
                unitPrice += variation.PriceAdjustment;
            }

            var lineItem = new OrderLineItem
            {
                MenuItemId = liReq.MenuItemId,
                MenuItemVariationId = liReq.VariationId,
                Quantity = liReq.Quantity,
                UnitPrice = unitPrice,
                SpecialInstructions = liReq.SpecialInstructions
            };

            decimal sidesTotal = 0;
            if (liReq.Sides != null)
            {
                foreach (var sideReq in liReq.Sides)
                {
                    if (!sides.TryGetValue(sideReq.SideId, out var side))
                        return BadRequest($"Side {sideReq.SideId} not found.");

                    lineItem.Sides.Add(new OrderLineItemSide
                    {
                        SideId = sideReq.SideId,
                        Price = side.Price,
                        Quantity = sideReq.Quantity
                    });
                    sidesTotal += side.Price * sideReq.Quantity;
                }
            }

            decimal toppingsTotal = 0;
            if (liReq.ToppingIds != null)
            {
                foreach (var toppingId in liReq.ToppingIds)
                {
                    if (!toppings.TryGetValue(toppingId, out var topping))
                        return BadRequest($"Topping {toppingId} not found.");

                    lineItem.Toppings.Add(new OrderLineItemTopping
                    {
                        ToppingId = toppingId,
                        Price = topping.Price
                    });
                    toppingsTotal += topping.Price;
                }
            }

            decimal lineDiscount = 0;
            if (liReq.Discounts != null)
            {
                foreach (var discReq in liReq.Discounts)
                {
                    lineItem.Discounts.Add(new OrderLineItemDiscount
                    {
                        DiscountType = discReq.DiscountType,
                        DiscountValue = discReq.DiscountValue,
                        Reason = discReq.Reason
                    });
                    lineDiscount += discReq.DiscountValue;
                }
            }

            lineItem.LineTotal = (unitPrice * liReq.Quantity) + sidesTotal + toppingsTotal - lineDiscount;
            subTotal += lineItem.LineTotal;
            discountTotal += lineDiscount;

            order.LineItems.Add(lineItem);
        }

        // Update customer fields and totals
        order.CustomerName = request.CustomerName;
        order.CustomerPhone = request.CustomerPhone;
        order.CustomerAddress = request.CustomerAddress;
        order.Notes = request.Notes;
        order.OrderType = request.OrderType;
        order.DeliveryFee = request.DeliveryFee;
        order.TaxAmount = request.TaxAmount;
        order.SubTotal = subTotal;
        order.DiscountTotal = discountTotal;
        order.TotalAmount = subTotal + request.TaxAmount + request.DeliveryFee;
        order.UpdatedAt = DateTime.UtcNow;

        // Audit log
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        db.OrderAuditLogs.Add(new OrderAuditLog
        {
            OrderId = id,
            Action = "Edited",
            PerformedByUserId = userId,
            Details = $"Order edited: customer={request.CustomerName}, items={request.LineItems.Count}, total={order.TotalAmount:F2}"
        });

        await db.SaveChangesAsync();

        // Reload with all related data for response
        var updated = await db.Orders
            .Include(o => o.CurrentStatus)
            .Include(o => o.LineItems).ThenInclude(li => li.MenuItem)
            .Include(o => o.LineItems).ThenInclude(li => li.Variation)
            .Include(o => o.LineItems).ThenInclude(li => li.Sides).ThenInclude(s => s.Side)
            .Include(o => o.LineItems).ThenInclude(li => li.Toppings).ThenInclude(t => t.Topping)
            .Include(o => o.LineItems).ThenInclude(li => li.Discounts)
            .Include(o => o.StatusHistory).ThenInclude(sh => sh.OrderStatus)
            .Include(o => o.UserAssignments)
            .FirstAsync(o => o.Id == id);

        return Ok(updated);
    }

    // PUT /api/orders/{id}/status
    [HttpPut("{id}/status")]
    [Authorize(Policy = "Orders.UpdateStatus")]
    [ProducesResponseType(204)]
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> UpdateStatus(int id, UpdateStatusRequest request)
    {
        var order = await db.Orders.FindAsync(id);
        if (order is null)
            return NotFound();

        // Validate transition is allowed
        var transition = await db.OrderStatusTransitions
            .FirstOrDefaultAsync(t => t.FromStatusId == order.CurrentStatusId && t.ToStatusId == request.StatusId);

        if (transition is null)
            return BadRequest("This status transition is not allowed.");

        // Check required role
        if (!string.IsNullOrEmpty(transition.RequiredRole))
        {
            if (!User.IsInRole(transition.RequiredRole))
                return Forbid();
        }

        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

        order.CurrentStatusId = request.StatusId;
        order.UpdatedAt = DateTime.UtcNow;

        db.OrderStatusHistory.Add(new OrderStatusHistory
        {
            OrderId = id,
            OrderStatusId = request.StatusId,
            ChangedByUserId = userId,
            Notes = request.Notes
        });

        var statusName = await db.OrderStatuses
            .Where(s => s.Id == request.StatusId)
            .Select(s => s.Name)
            .FirstAsync();

        db.OrderAuditLogs.Add(new OrderAuditLog
        {
            OrderId = id,
            Action = "StatusChanged",
            PerformedByUserId = userId,
            Details = $"Status changed to {statusName}"
        });

        await db.SaveChangesAsync();
        return NoContent();
    }

    // POST /api/orders/{id}/assign
    [HttpPost("{id}/assign")]
    [Authorize(Policy = "Orders.Assign")]
    [ProducesResponseType(typeof(OrderUserAssignment), 201)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<ActionResult<OrderUserAssignment>> Assign(int id, AssignUserRequest request)
    {
        var order = await db.Orders.FindAsync(id);
        if (order is null)
            return NotFound();

        var assignment = new OrderUserAssignment
        {
            OrderId = id,
            UserId = request.UserId,
            Role = request.Role
        };

        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

        db.OrderUserAssignments.Add(assignment);

        db.OrderAuditLogs.Add(new OrderAuditLog
        {
            OrderId = id,
            Action = "Assigned",
            PerformedByUserId = userId,
            Details = $"User {request.UserId} assigned as {request.Role}"
        });

        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new { id = order.Id }, assignment);
    }

    // DELETE /api/orders/{id}/assign/{assignmentId}
    [HttpDelete("{id}/assign/{assignmentId}")]
    [Authorize(Policy = "Orders.Assign")]
    [ProducesResponseType(204)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Unassign(int id, int assignmentId)
    {
        var assignment = await db.OrderUserAssignments
            .FirstOrDefaultAsync(a => a.Id == assignmentId && a.OrderId == id);

        if (assignment is null)
            return NotFound();

        assignment.IsActive = false;
        assignment.UnassignedAt = DateTime.UtcNow;

        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        db.OrderAuditLogs.Add(new OrderAuditLog
        {
            OrderId = id,
            Action = "Unassigned",
            PerformedByUserId = userId,
            Details = $"Assignment {assignmentId} removed"
        });

        await db.SaveChangesAsync();
        return NoContent();
    }

    // POST /api/orders/{id}/items/{lineItemId}/discount
    [HttpPost("{id}/items/{lineItemId}/discount")]
    [Authorize(Policy = "Orders.ApplyDiscount")]
    [ProducesResponseType(typeof(OrderLineItemDiscount), 201)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<ActionResult<OrderLineItemDiscount>> ApplyDiscount(int id, int lineItemId, ApplyDiscountRequest request)
    {
        var lineItem = await db.OrderLineItems
            .FirstOrDefaultAsync(li => li.Id == lineItemId && li.OrderId == id);

        if (lineItem is null)
            return NotFound();

        var discount = new OrderLineItemDiscount
        {
            OrderLineItemId = lineItemId,
            DiscountType = request.DiscountType,
            DiscountValue = request.DiscountValue,
            Reason = request.Reason
        };

        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

        db.OrderLineItemDiscounts.Add(discount);

        db.OrderAuditLogs.Add(new OrderAuditLog
        {
            OrderId = id,
            Action = "DiscountApplied",
            PerformedByUserId = userId,
            Details = $"{request.DiscountType} discount of {request.DiscountValue} applied to line item {lineItemId}"
        });

        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new { id }, discount);
    }

    // DELETE /api/orders/{id}
    [HttpDelete("{id}")]
    [Authorize(Policy = "Orders.Delete")]
    [ProducesResponseType(204)]
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Delete(int id)
    {
        var order = await db.Orders
            .Include(o => o.CurrentStatus)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        if (order.CurrentStatus.Name != "Pending" && order.CurrentStatus.Name != "Cancelled")
            return BadRequest("Only pending or cancelled orders can be deleted.");

        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

        // Transition to Cancelled if not already cancelled
        if (order.CurrentStatus.Name != "Cancelled")
        {
            var cancelledStatus = await db.OrderStatuses
                .FirstAsync(s => s.Name == "Cancelled");

            order.CurrentStatusId = cancelledStatus.Id;
            order.UpdatedAt = DateTime.UtcNow;

            db.OrderStatusHistory.Add(new OrderStatusHistory
            {
                OrderId = id,
                OrderStatusId = cancelledStatus.Id,
                ChangedByUserId = userId,
                Notes = "Order deleted"
            });
        }

        db.OrderAuditLogs.Add(new OrderAuditLog
        {
            OrderId = id,
            Action = "Deleted",
            PerformedByUserId = userId,
            Details = "Order deleted"
        });

        await db.SaveChangesAsync();
        return NoContent();
    }

    // GET /api/orders/statuses
    [HttpGet("statuses")]
    [Authorize(Policy = "Orders.View")]
    [ProducesResponseType(typeof(List<OrderStatus>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<ActionResult<List<OrderStatus>>> GetStatuses()
    {
        var statuses = await db.OrderStatuses
            .OrderBy(s => s.SortOrder)
            .ToListAsync();

        return Ok(statuses);
    }

    // GET /api/orders/statuses/{id}/transitions
    [HttpGet("statuses/{id}/transitions")]
    [Authorize(Policy = "Orders.View")]
    [ProducesResponseType(typeof(List<OrderStatusTransition>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<ActionResult<List<OrderStatusTransition>>> GetTransitions(int id)
    {
        var transitions = await db.OrderStatusTransitions
            .Include(t => t.ToStatus)
            .Where(t => t.FromStatusId == id)
            .ToListAsync();

        return Ok(transitions);
    }
}

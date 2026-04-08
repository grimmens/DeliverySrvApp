using DeliverySrvApp.Server.Auth;
using DeliverySrvApp.Server.Data;
using DeliverySrvApp.Server.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MenuItemsController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.MenuItems.View)]
    [ProducesResponseType(typeof(List<MenuItem>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<ActionResult<List<MenuItem>>> GetAll()
    {
        return await db.MenuItems
            .Include(m => m.Variations)
            .Include(m => m.MenuItemToppings).ThenInclude(mt => mt.Topping)
            .Include(m => m.MenuItemSides).ThenInclude(ms => ms.Side)
            .Include(m => m.MenuItemAllergens).ThenInclude(ma => ma.Allergen)
            .OrderBy(m => m.Category).ThenBy(m => m.Name)
            .ToListAsync();
    }

    [HttpGet("{id}")]
    [Authorize(Policy = Permissions.MenuItems.View)]
    [ProducesResponseType(typeof(MenuItem), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<ActionResult<MenuItem>> Get(int id)
    {
        var item = await db.MenuItems
            .Include(m => m.Variations)
            .Include(m => m.MenuItemToppings).ThenInclude(mt => mt.Topping)
            .Include(m => m.MenuItemSides).ThenInclude(ms => ms.Side)
            .Include(m => m.MenuItemAllergens).ThenInclude(ma => ma.Allergen)
            .FirstOrDefaultAsync(m => m.Id == id);

        if (item is null) return NotFound();
        return item;
    }

    [HttpPost]
    [Authorize(Policy = Permissions.MenuItems.Create)]
    [ProducesResponseType(typeof(MenuItem), 201)]
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<ActionResult<MenuItem>> Create(CreateMenuItemRequest request)
    {
        var item = new MenuItem
        {
            Name = request.Name,
            Description = request.Description,
            BasePrice = request.BasePrice,
            Category = request.Category,
            IsAvailable = request.IsAvailable,
            Variations = request.Variations?.Select(v => new MenuItemVariation
            {
                Name = v.Name,
                PriceAdjustment = v.PriceAdjustment,
                IsAvailable = v.IsAvailable
            }).ToList() ?? []
        };

        if (request.ToppingIds is { Count: > 0 })
        {
            var validIds = await db.Toppings
                .Where(t => request.ToppingIds.Contains(t.Id))
                .Select(t => t.Id)
                .ToListAsync();

            item.MenuItemToppings = validIds
                .Select(tid => new MenuItemTopping { ToppingId = tid })
                .ToList();
        }

        if (request.SideIds is { Count: > 0 })
        {
            var validIds = await db.Sides
                .Where(s => request.SideIds.Contains(s.Id))
                .Select(s => s.Id)
                .ToListAsync();

            item.MenuItemSides = validIds
                .Select(sid => new MenuItemSide { SideId = sid })
                .ToList();
        }

        if (request.AllergenIds is { Count: > 0 })
        {
            var validIds = await db.Allergens
                .Where(a => request.AllergenIds.Contains(a.Id))
                .Select(a => a.Id)
                .ToListAsync();

            item.MenuItemAllergens = validIds
                .Select(aid => new MenuItemAllergen { AllergenId = aid })
                .ToList();
        }

        db.MenuItems.Add(item);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new { id = item.Id }, item);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = Permissions.MenuItems.Edit)]
    [ProducesResponseType(204)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Update(int id, UpdateMenuItemRequest request)
    {
        var item = await db.MenuItems
            .Include(m => m.Variations)
            .Include(m => m.MenuItemToppings)
            .Include(m => m.MenuItemSides)
            .Include(m => m.MenuItemAllergens)
            .FirstOrDefaultAsync(m => m.Id == id);

        if (item is null) return NotFound();

        item.Name = request.Name;
        item.Description = request.Description;
        item.BasePrice = request.BasePrice;
        item.Category = request.Category;
        item.IsAvailable = request.IsAvailable;
        item.UpdatedAt = DateTime.UtcNow;

        // Replace variations
        item.Variations.Clear();
        if (request.Variations is { Count: > 0 })
        {
            item.Variations = request.Variations.Select(v => new MenuItemVariation
            {
                Name = v.Name,
                PriceAdjustment = v.PriceAdjustment,
                IsAvailable = v.IsAvailable
            }).ToList();
        }

        // Replace topping associations
        item.MenuItemToppings.Clear();
        if (request.ToppingIds is { Count: > 0 })
        {
            var validIds = await db.Toppings
                .Where(t => request.ToppingIds.Contains(t.Id))
                .Select(t => t.Id)
                .ToListAsync();

            item.MenuItemToppings = validIds
                .Select(tid => new MenuItemTopping { ToppingId = tid })
                .ToList();
        }

        // Replace side associations
        item.MenuItemSides.Clear();
        if (request.SideIds is { Count: > 0 })
        {
            var validIds = await db.Sides
                .Where(s => request.SideIds.Contains(s.Id))
                .Select(s => s.Id)
                .ToListAsync();

            item.MenuItemSides = validIds
                .Select(sid => new MenuItemSide { SideId = sid })
                .ToList();
        }

        // Replace allergen associations
        item.MenuItemAllergens.Clear();
        if (request.AllergenIds is { Count: > 0 })
        {
            var validIds = await db.Allergens
                .Where(a => request.AllergenIds.Contains(a.Id))
                .Select(a => a.Id)
                .ToListAsync();

            item.MenuItemAllergens = validIds
                .Select(aid => new MenuItemAllergen { AllergenId = aid })
                .ToList();
        }

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = Permissions.MenuItems.Delete)]
    [ProducesResponseType(204)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.MenuItems.FindAsync(id);
        if (item is null) return NotFound();

        db.MenuItems.Remove(item);
        await db.SaveChangesAsync();
        return NoContent();
    }

}

public record CreateMenuItemRequest
{
    public string Name { get; init; } = string.Empty;
    public string? Description { get; init; }
    public decimal BasePrice { get; init; }
    public string? Category { get; init; }
    public bool IsAvailable { get; init; } = true;
    public List<VariationRequest>? Variations { get; init; }
    public List<int>? ToppingIds { get; init; }
    public List<int>? SideIds { get; init; }
    public List<int>? AllergenIds { get; init; }
}

public record UpdateMenuItemRequest
{
    public string Name { get; init; } = string.Empty;
    public string? Description { get; init; }
    public decimal BasePrice { get; init; }
    public string? Category { get; init; }
    public bool IsAvailable { get; init; } = true;
    public List<VariationRequest>? Variations { get; init; }
    public List<int>? ToppingIds { get; init; }
    public List<int>? SideIds { get; init; }
    public List<int>? AllergenIds { get; init; }
}

public record VariationRequest
{
    public string Name { get; init; } = string.Empty;
    public decimal PriceAdjustment { get; init; }
    public bool IsAvailable { get; init; } = true;
}

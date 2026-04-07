using DeliverySrvApp.Server.Data;
using DeliverySrvApp.Server.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MenuItemsController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<MenuItem>>> GetAll()
    {
        return await db.MenuItems
            .Include(m => m.Variations)
            .Include(m => m.MenuItemToppings).ThenInclude(mt => mt.Topping)
            .OrderBy(m => m.Category).ThenBy(m => m.Name)
            .ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<MenuItem>> Get(int id)
    {
        var item = await db.MenuItems
            .Include(m => m.Variations)
            .Include(m => m.MenuItemToppings).ThenInclude(mt => mt.Topping)
            .FirstOrDefaultAsync(m => m.Id == id);

        if (item is null) return NotFound();
        return item;
    }

    [HttpPost]
    public async Task<ActionResult<MenuItem>> Create(CreateMenuItemRequest request)
    {
        var item = new MenuItem
        {
            Name = request.Name,
            Description = request.Description,
            BasePrice = request.BasePrice,
            ImageUrl = request.ImageUrl,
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

        db.MenuItems.Add(item);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new { id = item.Id }, item);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, UpdateMenuItemRequest request)
    {
        var item = await db.MenuItems
            .Include(m => m.Variations)
            .Include(m => m.MenuItemToppings)
            .FirstOrDefaultAsync(m => m.Id == id);

        if (item is null) return NotFound();

        item.Name = request.Name;
        item.Description = request.Description;
        item.BasePrice = request.BasePrice;
        item.ImageUrl = request.ImageUrl;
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

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await db.MenuItems.FindAsync(id);
        if (item is null) return NotFound();

        db.MenuItems.Remove(item);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id}/image")]
    public async Task<IActionResult> UploadImage(int id, IFormFile file)
    {
        var item = await db.MenuItems.FindAsync(id);
        if (item is null) return NotFound();

        var uploadsDir = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "images", "menu");
        Directory.CreateDirectory(uploadsDir);

        var extension = Path.GetExtension(file.FileName);
        var fileName = $"{id}_{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(uploadsDir, fileName);

        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        item.ImageUrl = $"/images/menu/{fileName}";
        item.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        return Ok(new { item.ImageUrl });
    }
}

public record CreateMenuItemRequest
{
    public string Name { get; init; } = string.Empty;
    public string? Description { get; init; }
    public decimal BasePrice { get; init; }
    public string? ImageUrl { get; init; }
    public string? Category { get; init; }
    public bool IsAvailable { get; init; } = true;
    public List<VariationRequest>? Variations { get; init; }
    public List<int>? ToppingIds { get; init; }
}

public record UpdateMenuItemRequest
{
    public string Name { get; init; } = string.Empty;
    public string? Description { get; init; }
    public decimal BasePrice { get; init; }
    public string? ImageUrl { get; init; }
    public string? Category { get; init; }
    public bool IsAvailable { get; init; } = true;
    public List<VariationRequest>? Variations { get; init; }
    public List<int>? ToppingIds { get; init; }
}

public record VariationRequest
{
    public string Name { get; init; } = string.Empty;
    public decimal PriceAdjustment { get; init; }
    public bool IsAvailable { get; init; } = true;
}

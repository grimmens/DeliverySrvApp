using DeliverySrvApp.Server.Auth;
using DeliverySrvApp.Server.Data;
using DeliverySrvApp.Server.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SidesController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.Sides.View)]
    public async Task<ActionResult<List<Side>>> GetAll()
    {
        return await db.Sides.OrderBy(s => s.Name).ToListAsync();
    }

    [HttpGet("{id}")]
    [Authorize(Policy = Permissions.Sides.View)]
    public async Task<ActionResult<Side>> Get(int id)
    {
        var side = await db.Sides.FindAsync(id);
        if (side is null) return NotFound();
        return side;
    }

    [HttpPost]
    [Authorize(Policy = Permissions.Sides.Create)]
    public async Task<ActionResult<Side>> Create(CreateSideRequest request)
    {
        var side = new Side
        {
            Name = request.Name,
            Description = request.Description,
            Price = request.Price,
            IsAvailable = request.IsAvailable
        };

        db.Sides.Add(side);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new { id = side.Id }, side);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = Permissions.Sides.Edit)]
    public async Task<IActionResult> Update(int id, CreateSideRequest request)
    {
        var side = await db.Sides.FindAsync(id);
        if (side is null) return NotFound();

        side.Name = request.Name;
        side.Description = request.Description;
        side.Price = request.Price;
        side.IsAvailable = request.IsAvailable;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = Permissions.Sides.Delete)]
    public async Task<IActionResult> Delete(int id)
    {
        var side = await db.Sides.FindAsync(id);
        if (side is null) return NotFound();

        db.Sides.Remove(side);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

public record CreateSideRequest
{
    public string Name { get; init; } = string.Empty;
    public string? Description { get; init; }
    public decimal Price { get; init; }
    public bool IsAvailable { get; init; } = true;
}

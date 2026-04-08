using DeliverySrvApp.Server.Auth;
using DeliverySrvApp.Server.Data;
using DeliverySrvApp.Server.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AllergensController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.Allergens.View)]
    public async Task<ActionResult<List<Allergen>>> GetAll()
    {
        return await db.Allergens.OrderBy(a => a.Name).ToListAsync();
    }

    [HttpGet("{id}")]
    [Authorize(Policy = Permissions.Allergens.View)]
    public async Task<ActionResult<Allergen>> Get(int id)
    {
        var allergen = await db.Allergens.FindAsync(id);
        if (allergen is null) return NotFound();
        return allergen;
    }

    [HttpPost]
    [Authorize(Policy = Permissions.Allergens.Create)]
    public async Task<ActionResult<Allergen>> Create(CreateAllergenRequest request)
    {
        var allergen = new Allergen
        {
            Name = request.Name,
            Icon = request.Icon,
        };

        db.Allergens.Add(allergen);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new { id = allergen.Id }, allergen);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = Permissions.Allergens.Edit)]
    public async Task<IActionResult> Update(int id, CreateAllergenRequest request)
    {
        var allergen = await db.Allergens.FindAsync(id);
        if (allergen is null) return NotFound();

        allergen.Name = request.Name;
        allergen.Icon = request.Icon;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = Permissions.Allergens.Delete)]
    public async Task<IActionResult> Delete(int id)
    {
        var allergen = await db.Allergens.FindAsync(id);
        if (allergen is null) return NotFound();

        db.Allergens.Remove(allergen);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

public record CreateAllergenRequest
{
    public string Name { get; init; } = string.Empty;
    public string? Icon { get; init; }
    public bool IsAvailable { get; init; } = true;
}

using DeliverySrvApp.Server.Auth;
using DeliverySrvApp.Server.Data;
using DeliverySrvApp.Server.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ToppingsController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.Toppings.View)]
    [ProducesResponseType(typeof(List<Topping>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<ActionResult<List<Topping>>> GetAll()
    {
        return await db.Toppings.OrderBy(t => t.Name).ToListAsync();
    }

    [HttpGet("{id}")]
    [Authorize(Policy = Permissions.Toppings.View)]
    [ProducesResponseType(typeof(Topping), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<ActionResult<Topping>> Get(int id)
    {
        var topping = await db.Toppings.FindAsync(id);
        if (topping is null) return NotFound();
        return topping;
    }

    [HttpPost]
    [Authorize(Policy = Permissions.Toppings.Create)]
    [ProducesResponseType(typeof(Topping), 201)]
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<ActionResult<Topping>> Create(CreateToppingRequest request)
    {
        var topping = new Topping
        {
            Name = request.Name,
            Price = request.Price,
            IsAvailable = request.IsAvailable
        };

        db.Toppings.Add(topping);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new { id = topping.Id }, topping);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = Permissions.Toppings.Edit)]
    [ProducesResponseType(204)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Update(int id, CreateToppingRequest request)
    {
        var topping = await db.Toppings.FindAsync(id);
        if (topping is null) return NotFound();

        topping.Name = request.Name;
        topping.Price = request.Price;
        topping.IsAvailable = request.IsAvailable;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = Permissions.Toppings.Delete)]
    [ProducesResponseType(204)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Delete(int id)
    {
        var topping = await db.Toppings.FindAsync(id);
        if (topping is null) return NotFound();

        db.Toppings.Remove(topping);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

public record CreateToppingRequest
{
    public string Name { get; init; } = string.Empty;
    public decimal Price { get; init; }
    public bool IsAvailable { get; init; } = true;
}

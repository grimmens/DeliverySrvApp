using DeliverySrvApp.Server.Data;
using DeliverySrvApp.Server.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ToppingsController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<Topping>>> GetAll()
    {
        return await db.Toppings.OrderBy(t => t.Name).ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Topping>> Get(int id)
    {
        var topping = await db.Toppings.FindAsync(id);
        if (topping is null) return NotFound();
        return topping;
    }

    [HttpPost]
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

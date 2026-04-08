using DeliverySrvApp.Server.Models;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Data;

public static class DemoDataSeeder
{
    public static async Task SeedDemoData(ApplicationDbContext db)
    {
        if (await db.Orders.AnyAsync())
            return;

        var allergens = await SeedAllergens(db);
        var toppings = await SeedToppings(db);
        var sides = await SeedSides(db);
        var menuItems = await SeedMenuItems(db, allergens, toppings, sides);
        var statuses = await db.OrderStatuses.ToDictionaryAsync(s => s.Name, s => s.Id);
        await SeedOrders(db, menuItems, toppings, sides, statuses);
    }

    private static async Task<Dictionary<string, Allergen>> SeedAllergens(ApplicationDbContext db)
    {
        if (await db.Allergens.AnyAsync())
            return await db.Allergens.ToDictionaryAsync(a => a.Name);

        var allergens = new List<Allergen>
        {
            new() { Name = "Gluten", Icon = "wheat" },
            new() { Name = "Dairy", Icon = "milk" },
            new() { Name = "Eggs", Icon = "egg" },
            new() { Name = "Nuts", Icon = "peanut" },
            new() { Name = "Soy", Icon = "soy" },
            new() { Name = "Shellfish", Icon = "shrimp" },
            new() { Name = "Fish", Icon = "fish" },
        };

        db.Allergens.AddRange(allergens);
        await db.SaveChangesAsync();
        return allergens.ToDictionary(a => a.Name);
    }

    private static async Task<Dictionary<string, Topping>> SeedToppings(ApplicationDbContext db)
    {
        if (await db.Toppings.AnyAsync())
            return await db.Toppings.ToDictionaryAsync(t => t.Name);

        var toppings = new List<Topping>
        {
            new() { Name = "Extra Cheese", Price = 1.50m },
            new() { Name = "Pepperoni", Price = 2.00m },
            new() { Name = "Mushrooms", Price = 1.00m },
            new() { Name = "Onions", Price = 0.75m },
            new() { Name = "Bell Peppers", Price = 0.75m },
            new() { Name = "Olives", Price = 1.00m },
            new() { Name = "Bacon", Price = 2.50m },
            new() { Name = "Jalape\u00f1os", Price = 0.75m },
            new() { Name = "Pineapple", Price = 1.00m },
            new() { Name = "Ham", Price = 2.00m },
        };

        db.Toppings.AddRange(toppings);
        await db.SaveChangesAsync();
        return toppings.ToDictionary(t => t.Name);
    }

    private static async Task<Dictionary<string, Side>> SeedSides(ApplicationDbContext db)
    {
        if (await db.Sides.AnyAsync())
            return await db.Sides.ToDictionaryAsync(s => s.Name);

        var sides = new List<Side>
        {
            new() { Name = "French Fries", Description = "Crispy golden fries", Price = 3.50m },
            new() { Name = "Garlic Bread", Description = "Toasted with garlic butter", Price = 4.00m },
            new() { Name = "Coleslaw", Description = "Creamy coleslaw", Price = 2.50m },
            new() { Name = "Caesar Salad", Description = "Romaine with Caesar dressing", Price = 5.00m },
            new() { Name = "Chicken Wings", Description = "6 pcs buffalo wings", Price = 7.50m },
            new() { Name = "Mozzarella Sticks", Description = "6 pcs with marinara", Price = 6.00m },
            new() { Name = "Onion Rings", Description = "Beer-battered onion rings", Price = 4.50m },
        };

        db.Sides.AddRange(sides);
        await db.SaveChangesAsync();
        return sides.ToDictionary(s => s.Name);
    }

    private static async Task<List<MenuItem>> SeedMenuItems(
        ApplicationDbContext db,
        Dictionary<string, Allergen> allergens,
        Dictionary<string, Topping> toppings,
        Dictionary<string, Side> sides)
    {
        if (await db.MenuItems.AnyAsync())
            return await db.MenuItems.Include(m => m.Variations).ToListAsync();

        var menuItems = new List<MenuItem>
        {
            new()
            {
                Name = "Margherita Pizza",
                Description = "Classic tomato sauce, mozzarella, fresh basil",
                BasePrice = 12.00m,
                Category = "Pizza",
                Variations = new List<MenuItemVariation>
                {
                    new() { Name = "Small (10\")", PriceAdjustment = -3.00m },
                    new() { Name = "Medium (12\")", PriceAdjustment = 0.00m },
                    new() { Name = "Large (14\")", PriceAdjustment = 3.00m },
                },
            },
            new()
            {
                Name = "Pepperoni Pizza",
                Description = "Tomato sauce, mozzarella, pepperoni",
                BasePrice = 14.00m,
                Category = "Pizza",
                Variations = new List<MenuItemVariation>
                {
                    new() { Name = "Small (10\")", PriceAdjustment = -3.00m },
                    new() { Name = "Medium (12\")", PriceAdjustment = 0.00m },
                    new() { Name = "Large (14\")", PriceAdjustment = 3.00m },
                },
            },
            new()
            {
                Name = "BBQ Chicken Pizza",
                Description = "BBQ sauce, grilled chicken, red onions, cilantro",
                BasePrice = 15.00m,
                Category = "Pizza",
                Variations = new List<MenuItemVariation>
                {
                    new() { Name = "Small (10\")", PriceAdjustment = -3.00m },
                    new() { Name = "Medium (12\")", PriceAdjustment = 0.00m },
                    new() { Name = "Large (14\")", PriceAdjustment = 3.00m },
                },
            },
            new()
            {
                Name = "Classic Burger",
                Description = "Beef patty, lettuce, tomato, pickles, special sauce",
                BasePrice = 10.50m,
                Category = "Burgers",
                Variations = new List<MenuItemVariation>
                {
                    new() { Name = "Single", PriceAdjustment = 0.00m },
                    new() { Name = "Double", PriceAdjustment = 4.00m },
                },
            },
            new()
            {
                Name = "Cheese Burger",
                Description = "Beef patty, American cheese, lettuce, tomato, pickles",
                BasePrice = 11.50m,
                Category = "Burgers",
                Variations = new List<MenuItemVariation>
                {
                    new() { Name = "Single", PriceAdjustment = 0.00m },
                    new() { Name = "Double", PriceAdjustment = 4.00m },
                },
            },
            new()
            {
                Name = "Chicken Wrap",
                Description = "Grilled chicken, mixed greens, ranch dressing",
                BasePrice = 9.00m,
                Category = "Wraps",
            },
            new()
            {
                Name = "Caesar Wrap",
                Description = "Grilled chicken, romaine, parmesan, Caesar dressing",
                BasePrice = 9.50m,
                Category = "Wraps",
            },
            new()
            {
                Name = "Spaghetti Bolognese",
                Description = "Traditional meat sauce over spaghetti",
                BasePrice = 13.00m,
                Category = "Pasta",
            },
            new()
            {
                Name = "Chicken Alfredo",
                Description = "Fettuccine in creamy Alfredo sauce with grilled chicken",
                BasePrice = 14.50m,
                Category = "Pasta",
            },
            new()
            {
                Name = "Garden Salad",
                Description = "Mixed greens, tomatoes, cucumbers, carrots, choice of dressing",
                BasePrice = 7.50m,
                Category = "Salads",
            },
        };

        db.MenuItems.AddRange(menuItems);
        await db.SaveChangesAsync();

        // Link allergens
        var allergenLinks = new List<MenuItemAllergen>
        {
            new() { MenuItemId = menuItems[0].Id, AllergenId = allergens["Gluten"].Id },
            new() { MenuItemId = menuItems[0].Id, AllergenId = allergens["Dairy"].Id },
            new() { MenuItemId = menuItems[1].Id, AllergenId = allergens["Gluten"].Id },
            new() { MenuItemId = menuItems[1].Id, AllergenId = allergens["Dairy"].Id },
            new() { MenuItemId = menuItems[2].Id, AllergenId = allergens["Gluten"].Id },
            new() { MenuItemId = menuItems[2].Id, AllergenId = allergens["Dairy"].Id },
            new() { MenuItemId = menuItems[3].Id, AllergenId = allergens["Gluten"].Id },
            new() { MenuItemId = menuItems[3].Id, AllergenId = allergens["Eggs"].Id },
            new() { MenuItemId = menuItems[4].Id, AllergenId = allergens["Gluten"].Id },
            new() { MenuItemId = menuItems[4].Id, AllergenId = allergens["Dairy"].Id },
            new() { MenuItemId = menuItems[4].Id, AllergenId = allergens["Eggs"].Id },
            new() { MenuItemId = menuItems[5].Id, AllergenId = allergens["Gluten"].Id },
            new() { MenuItemId = menuItems[6].Id, AllergenId = allergens["Gluten"].Id },
            new() { MenuItemId = menuItems[6].Id, AllergenId = allergens["Dairy"].Id },
            new() { MenuItemId = menuItems[7].Id, AllergenId = allergens["Gluten"].Id },
            new() { MenuItemId = menuItems[7].Id, AllergenId = allergens["Eggs"].Id },
            new() { MenuItemId = menuItems[8].Id, AllergenId = allergens["Gluten"].Id },
            new() { MenuItemId = menuItems[8].Id, AllergenId = allergens["Dairy"].Id },
        };
        db.MenuItemAllergens.AddRange(allergenLinks);

        // Link toppings to pizzas and burgers
        var pizzaIds = menuItems.Where(m => m.Category == "Pizza").Select(m => m.Id).ToList();
        var burgerIds = menuItems.Where(m => m.Category == "Burgers").Select(m => m.Id).ToList();

        var toppingLinks = new List<MenuItemTopping>();
        var pizzaToppings = new[] { "Extra Cheese", "Pepperoni", "Mushrooms", "Onions", "Bell Peppers", "Olives", "Bacon", "Jalape\u00f1os", "Pineapple", "Ham" };
        var burgerToppings = new[] { "Extra Cheese", "Mushrooms", "Onions", "Bacon", "Jalape\u00f1os" };

        foreach (var pizzaId in pizzaIds)
            foreach (var t in pizzaToppings)
                toppingLinks.Add(new MenuItemTopping { MenuItemId = pizzaId, ToppingId = toppings[t].Id });

        foreach (var burgerId in burgerIds)
            foreach (var t in burgerToppings)
                toppingLinks.Add(new MenuItemTopping { MenuItemId = burgerId, ToppingId = toppings[t].Id });

        db.MenuItemToppings.AddRange(toppingLinks);

        // Link sides to burgers and wraps
        var sideableIds = menuItems.Where(m => m.Category is "Burgers" or "Wraps").Select(m => m.Id).ToList();
        var sideNames = new[] { "French Fries", "Coleslaw", "Onion Rings" };

        var sideLinks = new List<MenuItemSide>();
        foreach (var itemId in sideableIds)
            foreach (var s in sideNames)
                sideLinks.Add(new MenuItemSide { MenuItemId = itemId, SideId = sides[s].Id });

        db.MenuItemSides.AddRange(sideLinks);

        await db.SaveChangesAsync();
        return menuItems;
    }

    private static async Task SeedOrders(
        ApplicationDbContext db,
        List<MenuItem> menuItems,
        Dictionary<string, Topping> toppings,
        Dictionary<string, Side> sides,
        Dictionary<string, int> statuses)
    {
        var now = DateTime.UtcNow;

        var orders = new List<Order>
        {
            // Order 1 - Delivered pizza order
            CreateOrder("Anna Schmidt", "+43 660 1234567", "Hauptstra\u00dfe 12, 1010 Wien",
                "Delivery", statuses["Delivered"], now.AddHours(-5), menuItems, toppings, sides,
                new OrderLineSpec("Margherita Pizza", "Large (14\")", 1, ("Extra Cheese", false), ("Mushrooms", false)),
                new OrderLineSpec("Pepperoni Pizza", "Medium (12\")", 2),
                new OrderLineSpec("French Fries", Side: "French Fries")),

            // Order 2 - Pending burger order
            CreateOrder("Max Bauer", "+43 660 9876543", "Mariahilfer Str. 45, 1060 Wien",
                "Delivery", statuses["Pending"], now.AddMinutes(-20), menuItems, toppings, sides,
                new OrderLineSpec("Classic Burger", "Double", 1, ("Bacon", false), ("Extra Cheese", false)),
                new OrderLineSpec("Cheese Burger", "Single", 1, ("Jalape\u00f1os", false)),
                new OrderLineSpec("French Fries", Side: "French Fries"),
                new OrderLineSpec("Onion Rings", Side: "Onion Rings")),

            // Order 3 - Preparing pasta order
            CreateOrder("Lisa Weber", "+43 660 5551234", "Landstra\u00dfer Hauptstr. 8, 1030 Wien",
                "Pickup", statuses["Preparing"], now.AddMinutes(-45), menuItems, toppings, sides,
                new OrderLineSpec("Spaghetti Bolognese", Quantity: 2),
                new OrderLineSpec("Chicken Alfredo", Quantity: 1),
                new OrderLineSpec("Garlic Bread", Side: "Garlic Bread")),

            // Order 4 - Confirmed wrap order
            CreateOrder("Stefan M\u00fcller", "+43 660 3334455", "Favoritenstr. 22, 1040 Wien",
                "Delivery", statuses["Confirmed"], now.AddMinutes(-30), menuItems, toppings, sides,
                new OrderLineSpec("Chicken Wrap", Quantity: 2),
                new OrderLineSpec("Caesar Wrap", Quantity: 1),
                new OrderLineSpec("Caesar Salad", Side: "Caesar Salad")),

            // Order 5 - Cancelled order
            CreateOrder("Julia Hofer", "+43 660 7778899", "Taborstr. 15, 1020 Wien",
                "Delivery", statuses["Cancelled"], now.AddHours(-3), menuItems, toppings, sides,
                notes: "Customer cancelled - wrong address",
                lines: new OrderLineSpec("BBQ Chicken Pizza", "Large (14\")", 1, ("Onions", false), ("Bacon", false))),

            // Order 6 - Out for delivery
            CreateOrder("Thomas Gruber", "+43 660 4445566", "Hernalser G\u00fcrtel 30, 1170 Wien",
                "Delivery", statuses["OutForDelivery"], now.AddHours(-1), menuItems, toppings, sides,
                new OrderLineSpec("Pepperoni Pizza", "Large (14\")", 1, ("Extra Cheese", false)),
                new OrderLineSpec("Classic Burger", "Single", 1),
                new OrderLineSpec("Chicken Wings", Side: "Chicken Wings")),

            // Order 7 - Ready for pickup
            CreateOrder("Sarah Berger", "+43 660 2223344", null,
                "Pickup", statuses["Ready"], now.AddMinutes(-15), menuItems, toppings, sides,
                new OrderLineSpec("Garden Salad", Quantity: 1),
                new OrderLineSpec("Chicken Wrap", Quantity: 1)),

            // Order 8 - Completed order from yesterday
            CreateOrder("Martin Steiner", "+43 660 6667788", "Praterstr. 55, 1020 Wien",
                "Delivery", statuses["Completed"], now.AddDays(-1), menuItems, toppings, sides,
                new OrderLineSpec("Margherita Pizza", "Medium (12\")", 3, ("Olives", false), ("Bell Peppers", false)),
                new OrderLineSpec("Mozzarella Sticks", Side: "Mozzarella Sticks")),
        };

        db.Orders.AddRange(orders);
        await db.SaveChangesAsync();
    }

    private record OrderLineSpec(
        string MenuItemName,
        string? VariationName = null,
        int Quantity = 1,
        (string Name, bool IsExtra)? Topping1 = null,
        (string Name, bool IsExtra)? Topping2 = null,
        string? Side = null);

    private static Order CreateOrder(
        string customerName,
        string? phone,
        string? address,
        string orderType,
        int statusId,
        DateTime createdAt,
        List<MenuItem> menuItems,
        Dictionary<string, Topping> toppings,
        Dictionary<string, Side> sides,
        params OrderLineSpec[] lines)
    {
        return CreateOrder(customerName, phone, address, orderType, statusId, createdAt,
            menuItems, toppings, sides, notes: null, lines: lines);
    }

    private static Order CreateOrder(
        string customerName,
        string? phone,
        string? address,
        string orderType,
        int statusId,
        DateTime createdAt,
        List<MenuItem> menuItems,
        Dictionary<string, Topping> toppings,
        Dictionary<string, Side> sides,
        string? notes,
        params OrderLineSpec[] lines)
    {
        decimal subTotal = 0;
        var lineItems = new List<OrderLineItem>();

        foreach (var spec in lines)
        {
            // Check if this is a side-only line (e.g., standalone side order)
            if (spec.Side != null && !menuItems.Any(m => m.Name == spec.MenuItemName))
            {
                var side = sides[spec.Side];
                // Side-only items still need a menu item reference; skip if no match
                continue;
            }

            var menuItem = menuItems.First(m => m.Name == spec.MenuItemName);
            var variation = spec.VariationName != null
                ? menuItem.Variations.FirstOrDefault(v => v.Name == spec.VariationName)
                : null;

            var unitPrice = menuItem.BasePrice + (variation?.PriceAdjustment ?? 0);
            var lineItem = new OrderLineItem
            {
                MenuItemId = menuItem.Id,
                MenuItemVariationId = variation?.Id,
                Quantity = spec.Quantity,
                UnitPrice = unitPrice,
                Toppings = new List<OrderLineItemTopping>(),
                Sides = new List<OrderLineItemSide>(),
            };

            decimal toppingTotal = 0;
            foreach (var t in new[] { spec.Topping1, spec.Topping2 })
            {
                if (t == null) continue;
                var topping = toppings[t.Value.Name];
                lineItem.Toppings.Add(new OrderLineItemTopping
                {
                    ToppingId = topping.Id,
                    Price = topping.Price,
                    IsExtra = t.Value.IsExtra,
                });
                toppingTotal += topping.Price;
            }

            if (spec.Side != null)
            {
                var side = sides[spec.Side];
                lineItem.Sides.Add(new OrderLineItemSide
                {
                    SideId = side.Id,
                    Price = side.Price,
                    Quantity = 1,
                });
                toppingTotal += side.Price;
            }

            lineItem.LineTotal = (unitPrice + toppingTotal) * spec.Quantity;
            subTotal += lineItem.LineTotal;
            lineItems.Add(lineItem);
        }

        var deliveryFee = orderType == "Delivery" ? 3.50m : 0m;
        var taxAmount = Math.Round(subTotal * 0.10m, 2);
        var totalAmount = subTotal + taxAmount + deliveryFee;

        return new Order
        {
            CustomerName = customerName,
            CustomerPhone = phone,
            CustomerAddress = address,
            Notes = notes,
            OrderType = orderType,
            CurrentStatusId = statusId,
            SubTotal = subTotal,
            TaxAmount = taxAmount,
            DeliveryFee = deliveryFee,
            DiscountTotal = 0,
            TotalAmount = totalAmount,
            CreatedAt = createdAt,
            UpdatedAt = createdAt,
            LineItems = lineItems,
            StatusHistory = new List<OrderStatusHistory>
            {
                new()
                {
                    OrderStatusId = statusId,
                    Notes = "Order created (demo data)",
                    CreatedAt = createdAt,
                },
            },
        };
    }
}

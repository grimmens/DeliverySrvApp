using DeliverySrvApp.Server.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        var roleManager = serviceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = serviceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var dbContext = serviceProvider.GetRequiredService<ApplicationDbContext>();

        await SeedRolesAsync(roleManager);
        await SeedOrderStatusesAsync(dbContext);
        await SeedOrderStatusTransitionsAsync(dbContext);
        await SeedAdminUserAsync(userManager);
        await DemoDataSeeder.SeedDemoData(dbContext);
    }

    private static async Task SeedRolesAsync(RoleManager<IdentityRole> roleManager)
    {
        string[] roles = { "GeneralManager", "Manager", "Driver", "Cashier" };

        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
            }
        }
    }

    private static async Task SeedOrderStatusesAsync(ApplicationDbContext dbContext)
    {
        if (await dbContext.OrderStatuses.AnyAsync())
            return;

        var statuses = new List<OrderStatus>
        {
            new() { Name = "Pending", SortOrder = 1, Color = "#FFA500", IsTerminal = false },
            new() { Name = "Confirmed", SortOrder = 2, Color = "#2196F3", IsTerminal = false },
            new() { Name = "Preparing", SortOrder = 3, Color = "#FF9800", IsTerminal = false },
            new() { Name = "Ready", SortOrder = 4, Color = "#4CAF50", IsTerminal = false },
            new() { Name = "OutForDelivery", SortOrder = 5, Color = "#9C27B0", IsTerminal = false },
            new() { Name = "Delivered", SortOrder = 6, Color = "#8BC34A", IsTerminal = true },
            new() { Name = "Completed", SortOrder = 7, Color = "#4CAF50", IsTerminal = true },
            new() { Name = "Cancelled", SortOrder = 8, Color = "#F44336", IsTerminal = true },
        };

        dbContext.OrderStatuses.AddRange(statuses);
        await dbContext.SaveChangesAsync();
    }

    private static async Task SeedOrderStatusTransitionsAsync(ApplicationDbContext dbContext)
    {
        if (await dbContext.OrderStatusTransitions.AnyAsync())
            return;

        var statuses = await dbContext.OrderStatuses.ToDictionaryAsync(s => s.Name, s => s.Id);

        var transitions = new List<OrderStatusTransition>
        {
            new() { FromStatusId = statuses["Pending"], ToStatusId = statuses["Confirmed"] },
            new() { FromStatusId = statuses["Confirmed"], ToStatusId = statuses["Preparing"] },
            new() { FromStatusId = statuses["Preparing"], ToStatusId = statuses["Ready"] },
            new() { FromStatusId = statuses["Ready"], ToStatusId = statuses["OutForDelivery"] },
            new() { FromStatusId = statuses["Ready"], ToStatusId = statuses["Completed"] },
            new() { FromStatusId = statuses["OutForDelivery"], ToStatusId = statuses["Delivered"] },
            new() { FromStatusId = statuses["Delivered"], ToStatusId = statuses["Completed"] },
        };

        // Any status can transition to Cancelled
        foreach (var status in statuses.Where(s => s.Key != "Cancelled"))
        {
            transitions.Add(new OrderStatusTransition
            {
                FromStatusId = status.Value,
                ToStatusId = statuses["Cancelled"]
            });
        }

        dbContext.OrderStatusTransitions.AddRange(transitions);
        await dbContext.SaveChangesAsync();
    }

    private static async Task SeedAdminUserAsync(UserManager<ApplicationUser> userManager)
    {
        const string adminEmail = "admin@delivery.local";

        if (await userManager.FindByEmailAsync(adminEmail) != null)
            return;

        var adminUser = new ApplicationUser
        {
            UserName = adminEmail,
            Email = adminEmail,
            EmailConfirmed = true,
            FirstName = "Admin",
            LastName = "User",
            IsActive = true,
        };

        var result = await userManager.CreateAsync(adminUser, "Admin123!");
        if (result.Succeeded)
        {
            await userManager.AddToRoleAsync(adminUser, "GeneralManager");
        }
    }
}

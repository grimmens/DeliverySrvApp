using DeliverySrvApp.Server.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser, IdentityRole, string>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<MenuItem> MenuItems => Set<MenuItem>();
    public DbSet<MenuItemVariation> MenuItemVariations => Set<MenuItemVariation>();
    public DbSet<Topping> Toppings => Set<Topping>();
    public DbSet<MenuItemTopping> MenuItemToppings => Set<MenuItemTopping>();
    public DbSet<Side> Sides => Set<Side>();
    public DbSet<MenuItemSide> MenuItemSides => Set<MenuItemSide>();
    public DbSet<Allergen> Allergens => Set<Allergen>();
    public DbSet<MenuItemAllergen> MenuItemAllergens => Set<MenuItemAllergen>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderLineItem> OrderLineItems => Set<OrderLineItem>();
    public DbSet<OrderLineItemSide> OrderLineItemSides => Set<OrderLineItemSide>();
    public DbSet<OrderLineItemTopping> OrderLineItemToppings => Set<OrderLineItemTopping>();
    public DbSet<OrderLineItemDiscount> OrderLineItemDiscounts => Set<OrderLineItemDiscount>();
    public DbSet<OrderStatus> OrderStatuses => Set<OrderStatus>();
    public DbSet<OrderStatusHistory> OrderStatusHistory => Set<OrderStatusHistory>();
    public DbSet<OrderStatusTransition> OrderStatusTransitions => Set<OrderStatusTransition>();
    public DbSet<OrderUserAssignment> OrderUserAssignments => Set<OrderUserAssignment>();
    public DbSet<OrderAuditLog> OrderAuditLogs => Set<OrderAuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<ApplicationUser>(entity =>
        {
            entity.Property(e => e.FirstName).HasMaxLength(100);
            entity.Property(e => e.LastName).HasMaxLength(100);
        });

        modelBuilder.Entity<MenuItem>(entity =>
        {
            entity.Property(e => e.Name).HasMaxLength(200);
            entity.Property(e => e.Description).HasMaxLength(1000);
            entity.Property(e => e.Category).HasMaxLength(100);
            entity.Property(e => e.BasePrice).HasPrecision(10, 2);
        });

        modelBuilder.Entity<MenuItemVariation>(entity =>
        {
            entity.Property(e => e.Name).HasMaxLength(200);
            entity.Property(e => e.PriceAdjustment).HasPrecision(10, 2);

            entity.HasOne(e => e.MenuItem)
                .WithMany(m => m.Variations)
                .HasForeignKey(e => e.MenuItemId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Topping>(entity =>
        {
            entity.Property(e => e.Name).HasMaxLength(200);
            entity.Property(e => e.Price).HasPrecision(10, 2);
        });

        modelBuilder.Entity<MenuItemTopping>(entity =>
        {
            entity.HasKey(e => new { e.MenuItemId, e.ToppingId });

            entity.HasOne(e => e.MenuItem)
                .WithMany(m => m.MenuItemToppings)
                .HasForeignKey(e => e.MenuItemId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Topping)
                .WithMany(t => t.MenuItemToppings)
                .HasForeignKey(e => e.ToppingId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Side>(entity =>
        {
            entity.Property(e => e.Name).HasMaxLength(200);
            entity.Property(e => e.Description).HasMaxLength(500);
            entity.Property(e => e.Price).HasPrecision(10, 2);
        });

        modelBuilder.Entity<MenuItemSide>(entity =>
        {
            entity.HasKey(e => new { e.MenuItemId, e.SideId });

            entity.HasOne(e => e.MenuItem)
                .WithMany(m => m.MenuItemSides)
                .HasForeignKey(e => e.MenuItemId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Side)
                .WithMany(s => s.MenuItemSides)
                .HasForeignKey(e => e.SideId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Allergen>(entity =>
        {
            entity.Property(e => e.Name).HasMaxLength(200);
            entity.Property(e => e.Icon).HasMaxLength(50);
        });

        modelBuilder.Entity<MenuItemAllergen>(entity =>
        {
            entity.HasKey(e => new { e.MenuItemId, e.AllergenId });

            entity.HasOne(e => e.MenuItem)
                .WithMany(m => m.MenuItemAllergens)
                .HasForeignKey(e => e.MenuItemId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Allergen)
                .WithMany(a => a.MenuItemAllergens)
                .HasForeignKey(e => e.AllergenId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.Property(e => e.CustomerName).HasMaxLength(200);
            entity.Property(e => e.CustomerPhone).HasMaxLength(50);
            entity.Property(e => e.CustomerAddress).HasMaxLength(500);
            entity.Property(e => e.Notes).HasMaxLength(1000);
            entity.Property(e => e.OrderType).HasMaxLength(50);
            entity.Property(e => e.SubTotal).HasPrecision(10, 2);
            entity.Property(e => e.TaxAmount).HasPrecision(10, 2);
            entity.Property(e => e.DeliveryFee).HasPrecision(10, 2);
            entity.Property(e => e.TotalAmount).HasPrecision(10, 2);
            entity.Property(e => e.DiscountTotal).HasPrecision(10, 2);

            entity.HasOne(e => e.CurrentStatus)
                .WithMany()
                .HasForeignKey(e => e.CurrentStatusId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderLineItem>(entity =>
        {
            entity.Property(e => e.SpecialInstructions).HasMaxLength(500);
            entity.Property(e => e.UnitPrice).HasPrecision(10, 2);
            entity.Property(e => e.LineTotal).HasPrecision(10, 2);

            entity.HasOne(e => e.Order)
                .WithMany(o => o.LineItems)
                .HasForeignKey(e => e.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.MenuItem)
                .WithMany()
                .HasForeignKey(e => e.MenuItemId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.Variation)
                .WithMany()
                .HasForeignKey(e => e.MenuItemVariationId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<OrderLineItemSide>(entity =>
        {
            entity.Property(e => e.Price).HasPrecision(10, 2);

            entity.HasOne(e => e.OrderLineItem)
                .WithMany(li => li.Sides)
                .HasForeignKey(e => e.OrderLineItemId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Side)
                .WithMany()
                .HasForeignKey(e => e.SideId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderLineItemTopping>(entity =>
        {
            entity.Property(e => e.Price).HasPrecision(10, 2);

            entity.HasOne(e => e.OrderLineItem)
                .WithMany(li => li.Toppings)
                .HasForeignKey(e => e.OrderLineItemId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Topping)
                .WithMany()
                .HasForeignKey(e => e.ToppingId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderLineItemDiscount>(entity =>
        {
            entity.Property(e => e.DiscountType).HasMaxLength(50);
            entity.Property(e => e.Reason).HasMaxLength(500);
            entity.Property(e => e.DiscountValue).HasPrecision(10, 2);

            entity.HasOne(e => e.OrderLineItem)
                .WithMany(li => li.Discounts)
                .HasForeignKey(e => e.OrderLineItemId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<OrderStatus>(entity =>
        {
            entity.Property(e => e.Name).HasMaxLength(100);
            entity.Property(e => e.Description).HasMaxLength(500);
            entity.Property(e => e.Color).HasMaxLength(7);
        });

        modelBuilder.Entity<OrderStatusHistory>(entity =>
        {
            entity.Property(e => e.ChangedByUserId).HasMaxLength(450);
            entity.Property(e => e.Notes).HasMaxLength(500);

            entity.HasOne(e => e.Order)
                .WithMany(o => o.StatusHistory)
                .HasForeignKey(e => e.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.OrderStatus)
                .WithMany()
                .HasForeignKey(e => e.OrderStatusId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderStatusTransition>(entity =>
        {
            entity.Property(e => e.RequiredRole).HasMaxLength(100);

            entity.HasOne(e => e.FromStatus)
                .WithMany()
                .HasForeignKey(e => e.FromStatusId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.ToStatus)
                .WithMany()
                .HasForeignKey(e => e.ToStatusId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderUserAssignment>(entity =>
        {
            entity.Property(e => e.UserId).HasMaxLength(450);
            entity.Property(e => e.Role).HasMaxLength(100);

            entity.HasOne(e => e.Order)
                .WithMany(o => o.UserAssignments)
                .HasForeignKey(e => e.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<OrderAuditLog>(entity =>
        {
            entity.Property(e => e.Action).HasMaxLength(100);
            entity.Property(e => e.PerformedByUserId).HasMaxLength(450);

            entity.HasOne(e => e.Order)
                .WithMany(o => o.AuditLogs)
                .HasForeignKey(e => e.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}

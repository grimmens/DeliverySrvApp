using DeliverySrvApp.Server.Models;
using Microsoft.EntityFrameworkCore;

namespace DeliverySrvApp.Server.Data;

public class ApplicationDbContext : DbContext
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

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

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
    }
}

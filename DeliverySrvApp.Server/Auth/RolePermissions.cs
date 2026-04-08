namespace DeliverySrvApp.Server.Auth;

public static class RolePermissions
{
    public static readonly Dictionary<string, string[]> Map = new()
    {
        ["GeneralManager"] = Permissions.All,

        ["Manager"] = new[]
        {
            Permissions.MenuItems.View, Permissions.MenuItems.Create, Permissions.MenuItems.Edit, Permissions.MenuItems.Delete,
            Permissions.Toppings.View, Permissions.Toppings.Create, Permissions.Toppings.Edit, Permissions.Toppings.Delete,
            Permissions.Sides.View, Permissions.Sides.Create, Permissions.Sides.Edit, Permissions.Sides.Delete,
            Permissions.Allergens.View, Permissions.Allergens.Create, Permissions.Allergens.Edit, Permissions.Allergens.Delete,
            Permissions.Orders.View, Permissions.Orders.Create, Permissions.Orders.Edit, Permissions.Orders.Delete,
            Permissions.Orders.Assign, Permissions.Orders.UpdateStatus, Permissions.Orders.ApplyDiscount,
            Permissions.Users.View, Permissions.Users.Create, Permissions.Users.Edit,
            Permissions.Settings.View
        },

        ["Cashier"] = new[]
        {
            Permissions.Orders.View, Permissions.Orders.Create, Permissions.Orders.Edit, Permissions.Orders.UpdateStatus,
            Permissions.MenuItems.View,
            Permissions.Toppings.View,
            Permissions.Sides.View,
            Permissions.Allergens.View
        },

        ["Driver"] = new[]
        {
            Permissions.Orders.View,
            Permissions.Orders.UpdateStatus
        }
    };
}

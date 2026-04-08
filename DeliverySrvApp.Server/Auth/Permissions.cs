namespace DeliverySrvApp.Server.Auth;

public static class Permissions
{
    public static class MenuItems
    {
        public const string View = "MenuItems.View";
        public const string Create = "MenuItems.Create";
        public const string Edit = "MenuItems.Edit";
        public const string Delete = "MenuItems.Delete";
    }

    public static class Toppings
    {
        public const string View = "Toppings.View";
        public const string Create = "Toppings.Create";
        public const string Edit = "Toppings.Edit";
        public const string Delete = "Toppings.Delete";
    }

    public static class Sides
    {
        public const string View = "Sides.View";
        public const string Create = "Sides.Create";
        public const string Edit = "Sides.Edit";
        public const string Delete = "Sides.Delete";
    }

    public static class Allergens
    {
        public const string View = "Allergens.View";
        public const string Create = "Allergens.Create";
        public const string Edit = "Allergens.Edit";
        public const string Delete = "Allergens.Delete";
    }

    public static class Orders
    {
        public const string View = "Orders.View";
        public const string Create = "Orders.Create";
        public const string Edit = "Orders.Edit";
        public const string Delete = "Orders.Delete";
        public const string Assign = "Orders.Assign";
        public const string UpdateStatus = "Orders.UpdateStatus";
        public const string ApplyDiscount = "Orders.ApplyDiscount";
    }

    public static class Users
    {
        public const string View = "Users.View";
        public const string Create = "Users.Create";
        public const string Edit = "Users.Edit";
        public const string Delete = "Users.Delete";
        public const string ManageRoles = "Users.ManageRoles";
    }

    public static class Settings
    {
        public const string View = "Settings.View";
        public const string Edit = "Settings.Edit";
    }

    public static string[] All => new[]
    {
        MenuItems.View, MenuItems.Create, MenuItems.Edit, MenuItems.Delete,
        Toppings.View, Toppings.Create, Toppings.Edit, Toppings.Delete,
        Sides.View, Sides.Create, Sides.Edit, Sides.Delete,
        Allergens.View, Allergens.Create, Allergens.Edit, Allergens.Delete,
        Orders.View, Orders.Create, Orders.Edit, Orders.Delete, Orders.Assign,
        Orders.UpdateStatus, Orders.ApplyDiscount,
        Users.View, Users.Create, Users.Edit, Users.Delete, Users.ManageRoles,
        Settings.View, Settings.Edit
    };
}

using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;

namespace DeliverySrvApp.Server.Auth;

public class PermissionAuthorizationHandler : AuthorizationHandler<PermissionRequirement>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        PermissionRequirement requirement)
    {
        var roles = context.User.FindAll(ClaimTypes.Role).Select(c => c.Value);

        foreach (var role in roles)
        {
            if (RolePermissions.Map.TryGetValue(role, out var permissions) &&
                permissions.Contains(requirement.Permission))
            {
                context.Succeed(requirement);
                break;
            }
        }

        return Task.CompletedTask;
    }
}

using System.Security.Claims;
using Microsoft.AspNetCore.Components.Authorization;

namespace DeliverySrvApp.BlazorClient;

/// <summary>
/// Authentication state provider that checks the server-side cookie session
/// by calling an API endpoint to get the current user's claims.
/// </summary>
public class CookieAuthenticationStateProvider : AuthenticationStateProvider
{
    private static readonly AuthenticationState Anonymous =
        new(new ClaimsPrincipal(new ClaimsIdentity()));

    public override Task<AuthenticationState> GetAuthenticationStateAsync()
    {
        // Placeholder — will be implemented in the next step to call the auth endpoint
        return Task.FromResult(Anonymous);
    }
}

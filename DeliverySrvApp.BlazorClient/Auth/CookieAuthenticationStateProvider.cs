using System.Net.Http.Json;
using System.Security.Claims;
using Microsoft.AspNetCore.Components.Authorization;

namespace DeliverySrvApp.BlazorClient.Auth;

public class CookieAuthenticationStateProvider : AuthenticationStateProvider
{
    private readonly IHttpClientFactory _httpClientFactory;
    private ClaimsPrincipal _currentUser = new(new ClaimsIdentity());

    public CookieAuthenticationStateProvider(IHttpClientFactory httpClientFactory)
    {
        _httpClientFactory = httpClientFactory;
    }

    public override async Task<AuthenticationState> GetAuthenticationStateAsync()
    {
        return new AuthenticationState(_currentUser);
    }

    // Call this on app init and after login
    public async Task<UserInfo?> FetchCurrentUserAsync()
    {
        try
        {
            var client = _httpClientFactory.CreateClient("API");
            var response = await client.GetAsync("/api/auth/me");
            if (!response.IsSuccessStatusCode)
            {
                MarkAsLoggedOut();
                return null;
            }
            var userInfo = await response.Content.ReadFromJsonAsync<UserInfo>();
            if (userInfo != null)
            {
                var claims = new List<Claim>
                {
                    new(ClaimTypes.NameIdentifier, userInfo.Id),
                    new(ClaimTypes.Email, userInfo.Email),
                    new(ClaimTypes.GivenName, userInfo.FirstName),
                    new(ClaimTypes.Surname, userInfo.LastName),
                };
                foreach (var role in userInfo.Roles)
                    claims.Add(new Claim(ClaimTypes.Role, role));
                foreach (var perm in userInfo.Permissions)
                    claims.Add(new Claim("Permission", perm));

                _currentUser = new ClaimsPrincipal(new ClaimsIdentity(claims, "cookie"));
                NotifyAuthenticationStateChanged(GetAuthenticationStateAsync());
                return userInfo;
            }
        }
        catch { /* network error — treat as logged out */ }
        MarkAsLoggedOut();
        return null;
    }

    public async Task<bool> LoginAsync(string email, string password)
    {
        var client = _httpClientFactory.CreateClient("API");
        var response = await client.PostAsJsonAsync("/api/auth/login", new { Email = email, Password = password });
        if (!response.IsSuccessStatusCode) return false;
        await FetchCurrentUserAsync();
        return true;
    }

    public async Task LogoutAsync()
    {
        var client = _httpClientFactory.CreateClient("API");
        await client.PostAsync("/api/auth/logout", null);
        MarkAsLoggedOut();
    }

    public bool HasPermission(string permission)
    {
        return _currentUser.Claims.Any(c => c.Type == "Permission" && c.Value == permission);
    }

    public bool HasAnyPermission(params string[] permissions)
    {
        return permissions.Any(HasPermission);
    }

    private void MarkAsLoggedOut()
    {
        _currentUser = new ClaimsPrincipal(new ClaimsIdentity());
        NotifyAuthenticationStateChanged(GetAuthenticationStateAsync());
    }
}

public class UserInfo
{
    public string Id { get; set; } = "";
    public string Email { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public List<string> Roles { get; set; } = new();
    public List<string> Permissions { get; set; } = new();
}

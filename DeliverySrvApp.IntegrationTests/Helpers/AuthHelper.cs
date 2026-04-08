using System.Net;
using System.Net.Http.Json;
using DeliverySrvApp.IntegrationTests.Fixtures;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DeliverySrvApp.IntegrationTests.Helpers;

public static class AuthHelper
{
    public const string AdminEmail = "admin@delivery.local";
    public const string AdminPassword = "Admin123!";

    /// <summary>
    /// Creates an HttpClient that uses a CookieContainer so auth cookies persist across requests.
    /// </summary>
    public static HttpClient CreateClientWithCookies(DeliveryApiFactory factory)
    {
        var cookieContainer = new CookieContainer();
        var client = factory.CreateDefaultClient(
            new CookieDelegatingHandler(cookieContainer));
        return client;
    }

    /// <summary>
    /// DelegatingHandler that adds cookie support by managing a CookieContainer.
    /// WebApplicationFactory's test server doesn't use HttpClientHandler,
    /// so we need a DelegatingHandler to manage cookies.
    /// </summary>
    private class CookieDelegatingHandler : DelegatingHandler
    {
        private readonly CookieContainer _cookieContainer;

        public CookieDelegatingHandler(CookieContainer cookieContainer)
        {
            _cookieContainer = cookieContainer;
        }

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var uri = request.RequestUri!;
            var cookieHeader = _cookieContainer.GetCookieHeader(uri);
            if (!string.IsNullOrEmpty(cookieHeader))
                request.Headers.Add("Cookie", cookieHeader);

            var response = await base.SendAsync(request, cancellationToken);

            if (response.Headers.TryGetValues("Set-Cookie", out var setCookieHeaders))
            {
                foreach (var cookie in setCookieHeaders)
                {
                    _cookieContainer.SetCookies(uri, cookie);
                }
            }

            return response;
        }
    }

    /// <summary>
    /// Logs in with the given credentials. Returns the HTTP response.
    /// The CookieContainer on the client's handler will automatically store auth cookies.
    /// </summary>
    public static async Task<HttpResponseMessage> LoginAsync(HttpClient client, string email, string password)
    {
        return await client.PostAsJsonAsync("/api/auth/login", new { Email = email, Password = password });
    }

    /// <summary>
    /// Logs in as the default admin user.
    /// </summary>
    public static async Task<HttpResponseMessage> LoginAsAdminAsync(HttpClient client)
    {
        return await LoginAsync(client, AdminEmail, AdminPassword);
    }

    /// <summary>
    /// Creates a new user (logged in as admin), then logs in as that user.
    /// Returns an HttpClient with auth cookies for the new user.
    /// </summary>
    public static async Task<HttpClient> CreateAndLoginUserAsync(
        DeliveryApiFactory factory,
        string email,
        string password,
        string firstName,
        string lastName,
        string role)
    {
        // First, login as admin to create the user
        var adminClient = CreateClientWithCookies(factory);
        var loginResponse = await LoginAsAdminAsync(adminClient);
        loginResponse.EnsureSuccessStatusCode();

        // Create the user via the admin API
        var createResponse = await adminClient.PostAsJsonAsync("/api/users", new
        {
            Email = email,
            Password = password,
            FirstName = firstName,
            LastName = lastName,
            Roles = new[] { role }
        });
        createResponse.EnsureSuccessStatusCode();
        adminClient.Dispose();

        // Now login as the new user with a fresh client
        var userClient = CreateClientWithCookies(factory);
        var userLoginResponse = await LoginAsync(userClient, email, password);
        userLoginResponse.EnsureSuccessStatusCode();

        return userClient;
    }
}

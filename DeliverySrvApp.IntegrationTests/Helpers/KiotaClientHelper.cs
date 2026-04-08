using DeliverySrvApp.ApiClient;
using DeliverySrvApp.IntegrationTests.Fixtures;
using Microsoft.Kiota.Abstractions;
using Microsoft.Kiota.Abstractions.Authentication;
using Microsoft.Kiota.Http.HttpClientLibrary;

namespace DeliverySrvApp.IntegrationTests.Helpers;

/// <summary>
/// No-op authentication provider for tests.
/// Auth is handled by cookies on the underlying HttpClient, not by Kiota's auth pipeline.
/// </summary>
public class CookieAuthenticationProvider : IAuthenticationProvider
{
    public Task AuthenticateRequestAsync(
        RequestInformation request,
        Dictionary<string, object>? additionalAuthenticationContext = null,
        CancellationToken cancellationToken = default)
    {
        // No-op — cookies are already on the HttpClient
        return Task.CompletedTask;
    }
}

public static class KiotaClientHelper
{
    /// <summary>
    /// Creates a DeliveryApiClient that wraps the given HttpClient with Kiota's request adapter.
    /// The HttpClient should already have auth cookies set via AuthHelper.
    /// </summary>
    public static DeliveryApiClient CreateApiClient(HttpClient httpClient)
    {
        var authProvider = new CookieAuthenticationProvider();
        var adapter = new HttpClientRequestAdapter(authProvider, httpClient: httpClient)
        {
            BaseUrl = httpClient.BaseAddress?.ToString().TrimEnd('/') ?? ""
        };
        return new DeliveryApiClient(adapter);
    }
}

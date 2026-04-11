using Microsoft.AspNetCore.Components.WebAssembly.Http;

namespace DeliverySrvApp.BlazorClient;

/// <summary>
/// Delegating handler that sets browser request credentials to Include,
/// so cookies are sent with every API request (same-origin or CORS).
/// </summary>
public class CookieHandler : DelegatingHandler
{
    protected override Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request,
        CancellationToken cancellationToken)
    {
        request.SetBrowserRequestCredentials(BrowserRequestCredentials.Include);
        return base.SendAsync(request, cancellationToken);
    }
}

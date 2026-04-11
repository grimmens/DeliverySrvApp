using Microsoft.AspNetCore.Components.Authorization;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.AspNetCore.Components.WebAssembly.Hosting;
using Microsoft.Kiota.Abstractions.Authentication;
using Microsoft.Kiota.Http.HttpClientLibrary;
using DeliverySrvApp.ApiClient;
using DeliverySrvApp.BlazorClient;
using DeliverySrvApp.BlazorClient.Auth;
using DeliverySrvApp.BlazorClient.Services;

var builder = WebAssemblyHostBuilder.CreateDefault(args);
builder.RootComponents.Add<App>("#app");
builder.RootComponents.Add<HeadOutlet>("head::after");

var apiBaseUrl = builder.Configuration.GetValue<string>("ApiBaseUrl")
    ?? "https://localhost:7141";

// Cookie handler so credentials are included in browser fetch requests
builder.Services.AddTransient<CookieHandler>();

// Named HttpClient for API calls
builder.Services.AddHttpClient("API", client =>
{
    client.BaseAddress = new Uri(apiBaseUrl);
}).AddHttpMessageHandler<CookieHandler>();

// Kiota-generated API client
builder.Services.AddScoped<DeliveryApiClient>(sp =>
{
    var httpClientFactory = sp.GetRequiredService<IHttpClientFactory>();
    var httpClient = httpClientFactory.CreateClient("API");

    var authProvider = new AnonymousAuthenticationProvider();
    var adapter = new HttpClientRequestAdapter(authProvider, httpClient: httpClient)
    {
        BaseUrl = apiBaseUrl.TrimEnd('/')
    };
    return new DeliveryApiClient(adapter);
});

// Auth
builder.Services.AddScoped<AuthenticationStateProvider, CookieAuthenticationStateProvider>();
builder.Services.AddAuthorizationCore();

// Notifications
builder.Services.AddScoped<NotificationService>();

// DevExpress
builder.Services.AddDevExpressBlazor();

await builder.Build().RunAsync();

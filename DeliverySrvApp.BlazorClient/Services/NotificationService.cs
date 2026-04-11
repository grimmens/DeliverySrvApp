namespace DeliverySrvApp.BlazorClient.Services;

public enum NotificationType { Success, Error, Warning, Info }

public class NotificationMessage
{
    public string Id { get; } = Guid.NewGuid().ToString();
    public string Text { get; set; } = "";
    public NotificationType Type { get; set; }
    public int DisplayTimeMs { get; set; }
}

public class NotificationService
{
    public event Action<NotificationMessage>? OnNotify;

    public void Success(string message) =>
        OnNotify?.Invoke(new() { Text = message, Type = NotificationType.Success, DisplayTimeMs = 3000 });

    public void Error(string message) =>
        OnNotify?.Invoke(new() { Text = message, Type = NotificationType.Error, DisplayTimeMs = 5000 });

    public void Warning(string message) =>
        OnNotify?.Invoke(new() { Text = message, Type = NotificationType.Warning, DisplayTimeMs = 4000 });

    public void Info(string message) =>
        OnNotify?.Invoke(new() { Text = message, Type = NotificationType.Info, DisplayTimeMs = 3000 });
}

using System.Globalization;

namespace DeliverySrvApp.BlazorClient.Utils;

public static class DateFormatUtils
{
    private static readonly CultureInfo EnUs = CultureInfo.GetCultureInfo("en-US");

    /// <summary>
    /// Format as full date+time, e.g. "Apr 9, 2026, 2:30 PM"
    /// </summary>
    public static string FormatDateTime(DateTime? dateTime)
    {
        if (dateTime == null) return "";
        return dateTime.Value.ToString("MMM d, yyyy, h:mm tt", EnUs);
    }

    /// <summary>
    /// Format as date-only, e.g. "Apr 9, 2026"
    /// </summary>
    public static string FormatDate(DateTime? dateTime)
    {
        if (dateTime == null) return "";
        return dateTime.Value.ToString("MMM d, yyyy", EnUs);
    }

    public static string FormatDateTime(DateTimeOffset? dateTime)
    {
        if (dateTime == null) return "";
        return dateTime.Value.ToString("MMM d, yyyy, h:mm tt", EnUs);
    }

    public static string FormatDate(DateTimeOffset? dateTime)
    {
        if (dateTime == null) return "";
        return dateTime.Value.ToString("MMM d, yyyy", EnUs);
    }

    public static string FormatDateTime(string? isoString)
    {
        if (string.IsNullOrEmpty(isoString)) return "";
        if (DateTimeOffset.TryParse(isoString, CultureInfo.InvariantCulture, DateTimeStyles.None, out var dto))
            return FormatDateTime(dto);
        return "";
    }

    public static string FormatDate(string? isoString)
    {
        if (string.IsNullOrEmpty(isoString)) return "";
        if (DateTimeOffset.TryParse(isoString, CultureInfo.InvariantCulture, DateTimeStyles.None, out var dto))
            return FormatDate(dto);
        return "";
    }
}

/**
 * Consistent date/time formatting utilities using Intl.DateTimeFormat.
 */

const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
});

const dateFormat = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
});

/** Format an ISO string as full date+time, e.g. "Apr 9, 2026, 2:30 PM" */
export function formatDateTime(isoString) {
    if (!isoString) return '';
    return dateTimeFormat.format(new Date(isoString));
}

/** Format an ISO string as date-only, e.g. "Apr 9, 2026" */
export function formatDate(isoString) {
    if (!isoString) return '';
    return dateFormat.format(new Date(isoString));
}

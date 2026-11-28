/**
 * The locale of every date, time and price the UI shows. The UI is English, so these are too: the browser's own locale
 * would mix in another language (a Hungarian browser shows "2026. okt. 14."). Times are still shown in the
 * viewer's own time zone.
 */
export const UI_LOCALE = 'en-US';

/**
 * Formats a day the API sent (reviews and replies carry `yyyy-MM-dd`; full ISO timestamps work too) as a short
 * English date, e.g. "Mar 10, 2026". A bare `yyyy-MM-dd` parses as UTC midnight, so the date
 * is formatted in UTC: in a time zone behind UTC it would otherwise show the day before. Anything that isn't a
 * full date (Spotify release dates can be just `2020` or `2020-05`) is returned as it is, because `Date` would
 * turn it into the first day of that year or month.
 * @param value The date string from the API.
 * @returns The formatted day, or the input itself.
 */
export function formatDay(value: string): string {
    if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return value;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(UI_LOCALE, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

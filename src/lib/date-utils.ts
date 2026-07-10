/* ─── Shared date helpers ─── */

/** Local date string `YYYY-MM-DD` (avoids UTC timezone issues). */
export function localDateKey(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

/** Parse a `YYYY-MM-DD` key as a local date (not UTC). */
export function parseLocalDateKey(key: string): Date {
    const [year, month, day] = key.split('-').map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
}

/** Shift a `YYYY-MM-DD` key by `delta` days, returning a new key. */
export function addDays(dateKey: string, delta: number): string {
    const d = parseLocalDateKey(dateKey);
    d.setDate(d.getDate() + delta);
    return localDateKey(d);
}

/** Format as `Mon D` (e.g. `Jan 5`). Accepts a timestamp, Date, or date string. */
export function formatMonthDay(value: number | string | Date): string {
    return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

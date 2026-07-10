import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { Note } from './db';
import { formatContextualTime, formatExactTime, formatRelativeShort } from './temporal';

const NOW = new Date(2026, 6, 10, 12, 0, 0, 0); // Fri Jul 10 2026, local noon
const DAY = 86_400_000;

function noteAt(msAgo: number, overrides: Partial<Note> = {}): Note {
    const ts = NOW.getTime() - msAgo;
    return {
        id: 'n1',
        title: 'Note',
        content: '',
        folderId: 'root',
        tags: [],
        starred: false,
        pinned: false,
        trashed: false,
        createdAt: new Date(ts).toISOString(),
        updatedAt: new Date(ts).toISOString(),
        wordCount: 0,
        ...overrides,
    };
}

describe('formatContextualTime', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(NOW);
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('returns "Just now" within the first minute', () => {
        expect(formatContextualTime(noteAt(30_000))).toBe('Just now');
    });

    it('returns minutes ago within the hour', () => {
        expect(formatContextualTime(noteAt(15 * 60_000))).toBe('15m ago');
    });

    it('shows a "Today" clock time earlier the same day', () => {
        expect(formatContextualTime(noteAt(4 * 3_600_000))).toMatch(/^Today,/);
    });

    it('detects a writing session when several notes cluster within the hour', () => {
        const target = noteAt(3 * 3_600_000);
        const sibling1 = noteAt(3 * 3_600_000 + 5 * 60_000, { id: 'a' });
        const sibling2 = noteAt(3 * 3_600_000 - 5 * 60_000, { id: 'b' });
        expect(formatContextualTime(target, [target, sibling1, sibling2])).toContain('writing session');
    });

    it('labels the previous day as "Yesterday"', () => {
        expect(formatContextualTime(noteAt(DAY))).toMatch(/^Yesterday/);
    });

    it('uses a weekday name earlier in the week', () => {
        // 3 days ago from Friday = Tuesday
        expect(formatContextualTime(noteAt(3 * DAY))).toMatch(/^Tuesday/);
    });

    it('labels last week with "Last <weekday>"', () => {
        expect(formatContextualTime(noteAt(10 * DAY))).toMatch(/^Last /);
    });

    it('reports whole weeks ago for 2-4 week ranges', () => {
        expect(formatContextualTime(noteAt(20 * DAY))).toBe('2 weeks ago');
    });

    it('shows month and day for older notes in the same year', () => {
        expect(formatContextualTime(noteAt(40 * DAY))).toMatch(/^[A-Z][a-z]{2} \d{1,2}$/);
    });

    it('includes the year for notes from a previous year', () => {
        expect(formatContextualTime(noteAt(400 * DAY))).toContain('2025');
    });
});

describe('formatExactTime', () => {
    it('produces a full human-readable timestamp', () => {
        const result = formatExactTime(NOW.getTime());
        expect(result).toContain('2026');
        expect(result).toMatch(/Jul/);
    });
});

describe('formatRelativeShort', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(NOW);
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('covers each magnitude bucket', () => {
        expect(formatRelativeShort(NOW.getTime())).toBe('now');
        expect(formatRelativeShort(NOW.getTime() - 5 * 60_000)).toBe('5m ago');
        expect(formatRelativeShort(NOW.getTime() - 3 * 3_600_000)).toBe('3h ago');
        expect(formatRelativeShort(NOW.getTime() - 2 * DAY)).toBe('2d ago');
        expect(formatRelativeShort(NOW.getTime() - 14 * DAY)).toBe('2w ago');
        expect(formatRelativeShort(NOW.getTime() - 60 * DAY)).toBe('2mo ago');
        expect(formatRelativeShort(NOW.getTime() - 400 * DAY)).toBe('1y ago');
    });
});

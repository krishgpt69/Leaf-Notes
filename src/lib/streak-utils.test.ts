import { describe, it, expect } from 'vitest';
import { localDateKey, parseLocalDateKey, addDays, buildStreakRuns } from './streak-utils';

describe('localDateKey', () => {
    it('formats a date as zero-padded YYYY-MM-DD in local time', () => {
        expect(localDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
        expect(localDateKey(new Date(2026, 6, 10))).toBe('2026-07-10');
    });
});

describe('parseLocalDateKey', () => {
    it('round-trips with localDateKey', () => {
        expect(localDateKey(parseLocalDateKey('2026-07-10'))).toBe('2026-07-10');
    });

    it('defaults missing month/day components', () => {
        const d = parseLocalDateKey('2026');
        expect(d.getMonth()).toBe(0);
        expect(d.getDate()).toBe(1);
    });
});

describe('addDays', () => {
    it('adds and subtracts days', () => {
        expect(addDays('2026-07-10', 5)).toBe('2026-07-15');
        expect(addDays('2026-07-10', -1)).toBe('2026-07-09');
    });

    it('rolls over month boundaries', () => {
        expect(addDays('2026-07-31', 1)).toBe('2026-08-01');
        expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    });
});

describe('buildStreakRuns', () => {
    it('returns an empty array when there is no activity', () => {
        expect(buildStreakRuns([], 0, false)).toEqual([]);
    });

    it('ignores days with no edits and malformed date keys', () => {
        const runs = buildStreakRuns(
            [
                { date: '2026-07-01', notesEdited: 0 },
                { date: 'not-a-date', notesEdited: 5 },
            ],
            0,
            false,
        );
        expect(runs).toEqual([]);
    });

    it('groups consecutive active days into runs, most recent first', () => {
        const runs = buildStreakRuns(
            [
                { date: '2026-07-01', notesEdited: 1 },
                { date: '2026-07-02', notesEdited: 2 },
                { date: '2026-07-04', notesEdited: 1 },
            ],
            0,
            false,
        );
        expect(runs).toHaveLength(2);
        expect(runs[0]).toMatchObject({ start: '2026-07-04', end: '2026-07-04', length: 1 });
        expect(runs[1]).toMatchObject({ start: '2026-07-01', end: '2026-07-02', length: 2 });
        expect(runs.every((r) => r.isCurrent === false)).toBe(true);
    });

    it('deduplicates repeated date entries', () => {
        const runs = buildStreakRuns(
            [
                { date: '2026-07-01', notesEdited: 1 },
                { date: '2026-07-01', notesEdited: 3 },
            ],
            0,
            false,
        );
        expect(runs).toHaveLength(1);
        expect(runs[0]).toMatchObject({ start: '2026-07-01', end: '2026-07-01', length: 1 });
    });

    it('flags the run matching the active streak as current', () => {
        const runs = buildStreakRuns(
            [
                { date: '2026-07-08', notesEdited: 1 },
                { date: '2026-07-09', notesEdited: 1 },
                { date: '2026-07-10', notesEdited: 1 },
            ],
            3,
            true,
            '2026-07-10',
        );
        expect(runs).toHaveLength(1);
        expect(runs[0]).toMatchObject({
            start: '2026-07-08',
            end: '2026-07-10',
            length: 3,
            isCurrent: true,
        });
    });

    it('anchors the current streak to yesterday when today is inactive', () => {
        const runs = buildStreakRuns(
            [
                { date: '2026-07-08', notesEdited: 1 },
                { date: '2026-07-09', notesEdited: 1 },
            ],
            2,
            false,
            '2026-07-10',
        );
        expect(runs[0]).toMatchObject({ start: '2026-07-08', end: '2026-07-09', isCurrent: true });
    });
});

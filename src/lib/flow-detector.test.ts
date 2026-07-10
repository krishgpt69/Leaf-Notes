import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { flowDetector, type FlowState } from './flow-detector';

describe('flowDetector', () => {
    let states: FlowState[];

    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 6, 10, 12, 0, 0, 0));
        states = [];
    });

    afterEach(() => {
        flowDetector.stop();
        vi.useRealTimers();
    });

    it('emits an idle state on tick when there has been no typing', () => {
        flowDetector.start((s) => states.push(s));
        vi.advanceTimersByTime(3000);
        expect(states.at(-1)).toEqual({
            score: 0,
            level: 'idle',
            wpm: 0,
            sessionMinutes: 0,
            streakWords: 0,
        });
    });

    it('reports words-per-minute and streak once the user types', () => {
        flowDetector.start((s) => states.push(s));
        for (let i = 0; i < 40; i++) flowDetector.recordKeystroke(false);
        flowDetector.recordWordChange(30);
        vi.advanceTimersByTime(3000);

        const last = states.at(-1)!;
        expect(last.wpm).toBe(60);
        expect(last.streakWords).toBe(30);
        expect(last.level).not.toBe('idle');
        expect(last.score).toBeGreaterThan(0);
    });

    it('does not let a shrinking word count reduce the streak', () => {
        flowDetector.start((s) => states.push(s));
        flowDetector.recordKeystroke(false);
        flowDetector.recordWordChange(10);
        flowDetector.recordWordChange(15);
        flowDetector.recordWordChange(12); // deletion — should not lower streak
        vi.advanceTimersByTime(3000);
        expect(states.at(-1)!.streakWords).toBe(15);
    });

    it('returns to idle after a long pause in typing', () => {
        flowDetector.start((s) => states.push(s));
        flowDetector.recordKeystroke(false);
        vi.advanceTimersByTime(33000);
        expect(states.at(-1)).toMatchObject({ score: 0, level: 'idle' });
    });

    it('stops emitting after stop() is called', () => {
        flowDetector.start((s) => states.push(s));
        flowDetector.stop();
        const count = states.length;
        vi.advanceTimersByTime(9000);
        expect(states.length).toBe(count);
    });
});

import { describe, it, expect } from 'vitest';
import type { Note } from './db';
import { detectActionItems, detectAllActionItems } from './action-detector';

function makeNote(content: string, overrides: Partial<Note> = {}): Note {
    return {
        id: 'n1',
        title: 'My Note',
        content,
        folderId: 'root',
        tags: [],
        starred: false,
        pinned: false,
        trashed: false,
        createdAt: '2026-07-10T12:00:00.000Z',
        updatedAt: '2026-07-10T12:00:00.000Z',
        wordCount: 0,
        ...overrides,
    };
}

describe('detectActionItems', () => {
    it('returns nothing for empty or trashed notes', () => {
        expect(detectActionItems(makeNote(''))).toEqual([]);
        expect(detectActionItems(makeNote('[ ] do something useful', { trashed: true }))).toEqual([]);
    });

    it('detects unchecked todo items with medium urgency', () => {
        const items = detectActionItems(makeNote('[ ] review the pull request'));
        const todo = items.find((i) => i.type === 'todo');
        expect(todo).toBeDefined();
        expect(todo?.urgency).toBe('medium');
        expect(todo?.text).toContain('review the pull request');
    });

    it('detects TODO comment markers', () => {
        const items = detectActionItems(makeNote('- TODO: wire up the settings panel'));
        expect(items.some((i) => i.type === 'todo' && i.text.includes('wire up the settings panel'))).toBe(true);
    });

    it('detects commitments with low urgency', () => {
        const items = detectActionItems(makeNote("I'll refactor the parser module soon"));
        const commitment = items.find((i) => i.type === 'commitment');
        expect(commitment).toBeDefined();
        expect(commitment?.urgency).toBe('low');
    });

    it('detects deadlines with high urgency', () => {
        const items = detectActionItems(makeNote('Submit the draft by Friday afternoon'));
        const deadline = items.find((i) => i.type === 'deadline');
        expect(deadline).toBeDefined();
        expect(deadline?.urgency).toBe('high');
    });

    it('detects follow-up actions', () => {
        const items = detectActionItems(makeNote('Follow up with the design team'));
        expect(items.some((i) => i.type === 'followup')).toBe(true);
    });

    it('deduplicates identical matches', () => {
        const items = detectActionItems(makeNote('[ ] ship the release\n[ ] ship the release'));
        const shipItems = items.filter((i) => i.text.includes('ship the release'));
        expect(shipItems).toHaveLength(1);
    });

    it('carries the note id and title onto each item', () => {
        const items = detectActionItems(makeNote('[ ] finish the docs', { id: 'abc', title: 'Docs' }));
        expect(items[0]).toMatchObject({ noteId: 'abc', noteTitle: 'Docs' });
    });

    it('falls back to "Untitled" when the note has no title', () => {
        const items = detectActionItems(makeNote('[ ] finish the docs', { title: '' }));
        expect(items[0].noteTitle).toBe('Untitled');
    });
});

describe('detectAllActionItems', () => {
    it('skips trashed notes', () => {
        const items = detectAllActionItems([
            makeNote('[ ] visible task item', { id: 'a' }),
            makeNote('[ ] hidden task item', { id: 'b', trashed: true }),
        ]);
        expect(items.some((i) => i.noteId === 'a')).toBe(true);
        expect(items.some((i) => i.noteId === 'b')).toBe(false);
    });

    it('sorts high-urgency deadlines ahead of low-urgency commitments', () => {
        const items = detectAllActionItems([
            makeNote("I'll clean up the codebase soon", { id: 'commit' }),
            makeNote('Ship it by Monday morning', { id: 'deadline' }),
        ]);
        expect(items[0].urgency).toBe('high');
    });

    it('caps the result at 25 items', () => {
        const notes = Array.from({ length: 40 }, (_, i) =>
            makeNote(`[ ] task number ${i} to complete`, { id: `n${i}` }),
        );
        expect(detectAllActionItems(notes).length).toBeLessThanOrEqual(25);
    });
});

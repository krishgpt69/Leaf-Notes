import { describe, it, expect } from 'vitest';
import { parseDocument } from './parser';

describe('parseDocument', () => {
    it('returns an empty array for empty input', () => {
        expect(parseDocument('')).toEqual([]);
    });

    it('treats plain text as a single text block', () => {
        const blocks = parseDocument('just some text\nsecond line');
        expect(blocks).toHaveLength(1);
        expect(blocks[0].type).toBe('text');
        expect(blocks[0].content).toBe('just some text\nsecond line');
    });

    it('parses a fenced block delimited by matching tags', () => {
        const blocks = parseDocument('(code)\nconsole.log(1)\n(code)');
        expect(blocks).toHaveLength(1);
        expect(blocks[0].type).toBe('code');
        expect(blocks[0].content).toBe('console.log(1)');
        expect(blocks[0].raw).toBe('(code)\nconsole.log(1)\n(code)');
    });

    it('captures preceding text as its own block', () => {
        const blocks = parseDocument('intro paragraph\n(quote)\nhello\n(quote)');
        expect(blocks).toHaveLength(2);
        expect(blocks[0]).toMatchObject({ type: 'text', content: 'intro paragraph' });
        expect(blocks[1]).toMatchObject({ type: 'quote', content: 'hello' });
    });

    it('extracts block arguments from the opening tag', () => {
        const blocks = parseDocument('(callout warning)\nbe careful\n(callout)');
        expect(blocks[0].type).toBe('callout');
        expect(blocks[0].args).toBe('warning');
        expect(blocks[0].content).toBe('be careful');
    });

    it('auto-closes a block that is never closed', () => {
        const blocks = parseDocument('(code)\nunterminated');
        expect(blocks).toHaveLength(1);
        expect(blocks[0].type).toBe('code');
        expect(blocks[0].content).toBe('unterminated');
    });

    it('treats a non-matching tag inside a block as literal content', () => {
        const blocks = parseDocument('(code)\n(quote)\nx\n(code)');
        expect(blocks).toHaveLength(1);
        expect(blocks[0].type).toBe('code');
        expect(blocks[0].content).toBe('(quote)\nx');
    });

    it('produces deterministic, stable block IDs', () => {
        const a = parseDocument('(code)\nhi\n(code)');
        const b = parseDocument('(code)\nhi\n(code)');
        expect(a[0].id).toBe(b[0].id);
        expect(a[0].id).toMatch(/^blk_/);
    });

    it('handles CRLF line endings', () => {
        const blocks = parseDocument('(quote)\r\nhello\r\n(quote)');
        expect(blocks[0].type).toBe('quote');
        expect(blocks[0].content).toBe('hello');
    });
});

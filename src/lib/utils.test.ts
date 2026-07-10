import { describe, it, expect } from 'vitest';
import {
    countWords,
    readingTime,
    extractTags,
    extractLinks,
    extractTitle,
    extractPreviewText,
    relativeTime,
    truncate,
} from './utils';

describe('countWords', () => {
    it('returns 0 for empty or whitespace-only strings', () => {
        expect(countWords('')).toBe(0);
        expect(countWords('   \n\t ')).toBe(0);
    });

    it('counts words separated by arbitrary whitespace', () => {
        expect(countWords('hello world')).toBe(2);
        expect(countWords('a  b\tc\nd')).toBe(4);
    });

    it('ignores leading and trailing whitespace', () => {
        expect(countWords('  one two  ')).toBe(2);
    });
});

describe('readingTime', () => {
    it('reports "less than a min" for very short content', () => {
        expect(readingTime(0)).toBe('less than a min');
        expect(readingTime(100)).toBe('1 min read');
    });

    it('rounds up to whole minutes at 200 wpm', () => {
        expect(readingTime(200)).toBe('1 min read');
        expect(readingTime(201)).toBe('2 min read');
        expect(readingTime(400)).toBe('2 min read');
    });
});

describe('extractTags', () => {
    it('returns an empty array when there are no tags', () => {
        expect(extractTags('no tags here')).toEqual([]);
    });

    it('extracts hashtags at the start of the string and after whitespace', () => {
        expect(extractTags('#foo bar #baz')).toEqual(['foo', 'baz']);
    });

    it('supports slashes and hyphens in tag names', () => {
        expect(extractTags('#foo/bar #hello-world')).toEqual(['foo/bar', 'hello-world']);
    });

    it('deduplicates repeated tags', () => {
        expect(extractTags('#foo #foo #foo')).toEqual(['foo']);
    });

    it('does not treat "#" embedded in a word as a tag', () => {
        expect(extractTags('color#fff')).toEqual([]);
    });
});

describe('extractLinks', () => {
    it('returns an empty array when there are no wiki links', () => {
        expect(extractLinks('plain text')).toEqual([]);
    });

    it('extracts wiki link titles and trims whitespace', () => {
        expect(extractLinks('see [[ Note A ]] and [[Note B]]')).toEqual(['Note A', 'Note B']);
    });

    it('deduplicates repeated links', () => {
        expect(extractLinks('[[Same]] [[Same]]')).toEqual(['Same']);
    });
});

describe('extractTitle', () => {
    it('prefers the first markdown H1 heading', () => {
        expect(extractTitle('intro\n# Real Title\nbody')).toBe('Real Title');
    });

    it('falls back to the first non-empty, non-block-tag line', () => {
        expect(extractTitle('\n\nFirst line here\nsecond')).toBe('First line here');
    });

    it('skips lines that are block tags', () => {
        expect(extractTitle('(code)\nactual title')).toBe('actual title');
    });

    it('returns "Untitled" for empty content', () => {
        expect(extractTitle('')).toBe('Untitled');
        expect(extractTitle('   \n  ')).toBe('Untitled');
    });

    it('truncates a long fallback line to 80 characters', () => {
        const long = 'x'.repeat(120);
        expect(extractTitle(long)).toHaveLength(80);
    });
});

describe('extractPreviewText', () => {
    it('returns an empty string for empty content', () => {
        expect(extractPreviewText('')).toBe('');
    });

    it('skips the leading heading (used as the title) and strips markdown', () => {
        expect(extractPreviewText('# My Note\nSome **bold** body text')).toBe('Some bold body text');
    });

    it('truncates with an ellipsis when longer than the max', () => {
        const result = extractPreviewText('word '.repeat(50), 20);
        expect(result.endsWith('…')).toBe(true);
        expect(result.length).toBe(21);
    });
});

describe('relativeTime', () => {
    it('returns "Just now" for the current moment', () => {
        expect(relativeTime(Date.now())).toBe('Just now');
    });

    it('formats minutes, hours, and days', () => {
        expect(relativeTime(Date.now() - 5 * 60_000)).toBe('5m ago');
        expect(relativeTime(Date.now() - 3 * 3_600_000)).toBe('3h ago');
        expect(relativeTime(Date.now() - 2 * 86_400_000)).toBe('2d ago');
    });

    it('accepts ISO date strings', () => {
        const iso = new Date(Date.now() - 10 * 60_000).toISOString();
        expect(relativeTime(iso)).toBe('10m ago');
    });

    it('falls back to a formatted date beyond a week', () => {
        const old = Date.now() - 30 * 86_400_000;
        expect(relativeTime(old)).not.toMatch(/ago|Just now/);
    });
});

describe('truncate', () => {
    it('leaves strings within the limit untouched', () => {
        expect(truncate('hello', 10)).toBe('hello');
    });

    it('appends an ellipsis when over the limit', () => {
        expect(truncate('hello world', 5)).toBe('hello...');
    });
});

import { describe, expect, it } from 'vitest';
import { PageRangeError, describePages, parsePageRanges } from '../server/lib/pageRanges.js';

describe('parsePageRanges', () => {
  it('returns all pages for blank or "all"', () => {
    expect(parsePageRanges('', 4)).toEqual([0, 1, 2, 3]);
    expect(parsePageRanges('all', 3)).toEqual([0, 1, 2]);
    expect(parsePageRanges('  ALL  ', 2)).toEqual([0, 1]);
  });

  it('parses single pages, ranges, open-ended bounds, and preserves selection order', () => {
    expect(parsePageRanges('3', 5)).toEqual([2]);
    expect(parsePageRanges('2-4', 5)).toEqual([1, 2, 3]);
    expect(parsePageRanges('4-', 6)).toEqual([3, 4, 5]);
    expect(parsePageRanges('-2', 5)).toEqual([0, 1]);
    expect(parsePageRanges('5, 1-2, 4-', 6)).toEqual([4, 0, 1, 3, 5]);
  });

  it('deduplicates overlapping page selections', () => {
    expect(parsePageRanges('1-3, 2-4, 1', 5)).toEqual([0, 1, 2, 3]);
  });

  it('rejects out-of-range, inverted, or malformed syntax', () => {
    expect(() => parsePageRanges('0', 5)).toThrow(PageRangeError);
    expect(() => parsePageRanges('1-6', 5)).toThrow(PageRangeError);
    expect(() => parsePageRanges('4-2', 5)).toThrow(PageRangeError);
    expect(() => parsePageRanges('-', 5)).toThrow(PageRangeError);
    expect(() => parsePageRanges('abc', 5)).toThrow(PageRangeError);
  });
});

describe('describePages', () => {
  it('compresses contiguous runs cleanly', () => {
    expect(describePages([1, 2, 3, 7, 10, 11, 12])).toBe('1-3, 7, 10-12');
    expect(describePages([5])).toBe('5');
    expect(describePages([])).toBe('');
  });
});

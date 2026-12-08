export interface ClientPageRangeResult {
  valid: boolean;
  pages: number[]; // 1-based page numbers
  error?: string;
}

/**
 * Validate and parse human page ranges like "1-3, 5, 8-" on the client
 * for instant inline feedback.
 */
export function parseClientPageRanges(input: string, pageCount: number): ClientPageRangeResult {
  if (pageCount < 1) {
    return { valid: false, pages: [], error: 'Document has no pages.' };
  }

  const raw = input.trim();
  if (raw === '' || /^all$/i.test(raw)) {
    return {
      valid: true,
      pages: Array.from({ length: pageCount }, (_, i) => i + 1),
    };
  }

  if (!/^[\d,\-\s]+$/.test(raw)) {
    return {
      valid: false,
      pages: [],
      error: 'Use numbers, commas, and dashes (e.g. 1-3, 5).',
    };
  }

  const segments = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0) {
    return { valid: false, pages: [], error: 'Enter a range or leave blank for all pages.' };
  }

  const seen = new Set<number>();
  const pages: number[] = [];

  for (const segment of segments) {
    const match = /^(\d+)?\s*-\s*(\d+)?$/.exec(segment);
    let start: number;
    let end: number;

    if (match) {
      if (!match[1] && !match[2]) {
        return { valid: false, pages: [], error: 'A dash needs a page number on at least one side.' };
      }
      start = match[1] ? Number(match[1]) : 1;
      end = match[2] ? Number(match[2]) : pageCount;
    } else if (/^\d+$/.test(segment)) {
      start = Number(segment);
      end = start;
    } else {
      return { valid: false, pages: [], error: `"${segment}" is not a valid range.` };
    }

    if (start < 1 || end < 1 || start > pageCount || end > pageCount) {
      return {
        valid: false,
        pages: [],
        error: `Pages must be between 1 and ${pageCount}.`,
      };
    }
    if (start > end) {
      return {
        valid: false,
        pages: [],
        error: `Range "${segment}" ends before it starts.`,
      };
    }

    for (let p = start; p <= end; p += 1) {
      if (!seen.has(p)) {
        seen.add(p);
        pages.push(p);
      }
    }
  }

  return { valid: true, pages };
}

/** Compress 1-based page numbers into compact notation like "1-3, 7, 10-12". */
export function describeClientPages(pages: number[]): string {
  const sorted = [...new Set(pages)].filter((p) => p >= 1).sort((a, b) => a - b);
  if (sorted.length === 0) return '';

  const parts: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i += 1) {
    const curr = sorted[i];
    if (curr === prev + 1) {
      prev = curr;
    } else {
      parts.push(start === prev ? String(start) : `${start}-${prev}`);
      start = curr;
      prev = curr;
    }
  }
  parts.push(start === prev ? String(start) : `${start}-${prev}`);
  return parts.join(', ');
}

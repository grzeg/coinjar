/**
 * Testing Library collapses all whitespace (including U+00A0) in the DOM text
 * but not in the expected string. Money text uses non-breaking spaces, so
 * expected values go through this first (CLAUDE.md section 6).
 */
export function normalizeSpace(text: string): string {
  return text.replace(/\s+/g, ' ');
}

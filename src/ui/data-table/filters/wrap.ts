/** Lines of chips under the toolbar before they fold into a count. */
export const FILTER_LINES = 2;

/** How many lines chips of these widths take in `room`, a wider one taking a line of its own. */
export function wrapLines(widths: readonly number[], gap: number, room: number): number {
  let lines = 0;
  let used = Infinity;
  for (const width of widths) {
    const chip = Math.min(width, room);
    if (used + gap + chip > room + 0.5) {
      lines += 1;
      used = chip;
    } else used += gap + chip;
  }
  return lines;
}

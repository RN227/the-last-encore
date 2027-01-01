export const SIGNAL_LOG_DESCRIPTION =
  "Verified press mentions, official hints, and filtered rumour checks from major music outlets. Acts move to Rumour Heating Up only once corroborated signals reach 70/100.";

export const SIGNAL_LOG_EMPTY = "No corroborated European tour or reunion signals yet.";

export function signalLogEmpty(region: "europe" | "us" = "europe"): string {
  return region === "us"
    ? "No corroborated US tour or reunion signals yet."
    : SIGNAL_LOG_EMPTY;
}

export function signalLogDefaultOpen(signalCount: number): boolean {
  return signalCount === 0;
}

export function signalCountLabel(signalCount: number): string {
  return signalCount === 1 ? "1 signal" : `${signalCount} signals`;
}

/** Calendar date shown in the signal log (`YYYY-MM-DD`), or null when undated. */
export function signalDisplayDate(publishedAt: string | null): string | null {
  return publishedAt ? publishedAt.slice(0, 10) : null;
}

/**
 * Newest first by the visitor-facing signal date, then higher credibility.
 * Undated signals sort last (still score-tied among themselves).
 */
export function sortSignalsForLog<T extends { publishedAt: string | null; credibility: number }>(
  signals: readonly T[],
): T[] {
  return [...signals].sort((a, b) => {
    const aDate = signalDisplayDate(a.publishedAt);
    const bDate = signalDisplayDate(b.publishedAt);
    if (aDate && bDate) {
      const byDate = bDate.localeCompare(aDate);
      if (byDate !== 0) return byDate;
      return b.credibility - a.credibility;
    }
    if (aDate && !bDate) return -1;
    if (!aDate && bDate) return 1;
    return b.credibility - a.credibility;
  });
}

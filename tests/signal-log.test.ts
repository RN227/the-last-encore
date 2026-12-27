import { describe, expect, it } from "vitest";
import { loadBoard } from "../src/lib/board";
import {
  SIGNAL_LOG_DESCRIPTION,
  SIGNAL_LOG_EMPTY,
  signalCountLabel,
  signalDisplayDate,
  signalLogDefaultOpen,
  signalLogEmpty,
  sortSignalsForLog,
} from "../src/lib/signal-log";

describe("signal log disclosure defaults", () => {
  const byId = Object.fromEntries(loadBoard().bands.map((band) => [band.artistId, band]));

  it("starts collapsed when an act has signals", () => {
    expect(byId.oasis.signals.length).toBeGreaterThan(0);
    expect(signalLogDefaultOpen(byId.oasis.signals.length)).toBe(false);
    expect(signalCountLabel(byId.oasis.signals.length)).toBe("8 signals");
  });

  it("starts expanded when an act has no signals", () => {
    expect(byId["mark-knopfler"].signals).toHaveLength(0);
    expect(signalLogDefaultOpen(byId["mark-knopfler"].signals.length)).toBe(true);
    expect(signalCountLabel(0)).toBe("0 signals");
    expect(SIGNAL_LOG_EMPTY).toBe("No corroborated European tour or reunion signals yet.");
    expect(signalLogEmpty("us")).toBe("No corroborated US tour or reunion signals yet.");
  });

  it("keeps the signal log explainer", () => {
    expect(SIGNAL_LOG_DESCRIPTION).toBe(
      "Verified press mentions, official hints, and filtered rumour checks from major music outlets. Acts move to Rumour Heating Up only once corroborated signals reach 70/100.",
    );
    expect(signalCountLabel(1)).toBe("1 signal");
  });
});

describe("signal log ordering", () => {
  it("orders by displayed date newest first, score for same-day ties, undated last", () => {
    const ordered = sortSignalsForLog([
      { id: "old-high", publishedAt: "2026-01-01T12:00:00.000Z", credibility: 95 },
      { id: "undated-low", publishedAt: null, credibility: 40 },
      { id: "new-low", publishedAt: "2026-12-20T08:00:00.000Z", credibility: 60 },
      { id: "same-day-high", publishedAt: "2026-12-20T18:00:00.000Z", credibility: 90 },
      { id: "undated-high", publishedAt: null, credibility: 80 },
      { id: "mid", publishedAt: "2026-06-15T00:00:00.000Z", credibility: 70 },
    ]);

    expect(ordered.map((signal) => signal.id)).toEqual([
      "same-day-high",
      "new-low",
      "mid",
      "old-high",
      "undated-high",
      "undated-low",
    ]);
    expect(ordered.map((signal) => signalDisplayDate(signal.publishedAt))).toEqual([
      "2026-12-20",
      "2026-12-20",
      "2026-06-15",
      "2026-01-01",
      null,
      null,
    ]);
  });

  it("keeps a collapsed subset as the newest signals", () => {
    const scoredFirst = [
      { id: "high-old", publishedAt: "2026-02-01T00:00:00.000Z", credibility: 99 },
      { id: "mid-new", publishedAt: "2026-11-01T00:00:00.000Z", credibility: 50 },
      { id: "low-newest", publishedAt: "2026-12-01T00:00:00.000Z", credibility: 40 },
      { id: "undated", publishedAt: null, credibility: 100 },
    ];

    expect(sortSignalsForLog(scoredFirst).slice(0, 2).map((signal) => signal.id)).toEqual([
      "low-newest",
      "mid-new",
    ]);
  });
});

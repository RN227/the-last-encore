import { describe, expect, it } from "vitest";
import { sampleFloydArtist, sampleOasisArtist, sampleQuietRecord } from "./fixtures/sample-board";
import {
  baseRateFromLastShow,
  clampPredictionScore,
  computeActPrediction,
  isPredictionEligible,
  PREDICTION_HALF_LIFE_DAYS,
  PREDICTION_SCORE_CEILING,
  PREDICTION_SCORE_FLOOR,
  recencyDecay,
  retirementPenaltyFor,
  signalHeatScore,
} from "../src/lib/prediction";
import type { Signal } from "../src/lib/schema";

function signal(partial: Partial<Signal> & Pick<Signal, "id" | "title" | "credibility" | "publishedAt">): Signal {
  return {
    sourceName: "NME",
    sourceUrl: "https://www.nme.com/news/example",
    breakdown: {
      sourceKind: "major_music_press",
      base: 70,
      boosts: [],
      penalties: [],
      corroboration: 0,
      total: partial.credibility,
    },
    ...partial,
  };
}

const now = new Date("2027-01-01T12:00:00.000Z");

describe("prediction scoring", () => {
  it("uses a 45-day half-life for recency decay", () => {
    expect(PREDICTION_HALF_LIFE_DAYS).toBe(45);
    expect(recencyDecay(0)).toBe(1);
    expect(recencyDecay(45)).toBeCloseTo(0.5, 5);
    expect(recencyDecay(90)).toBeCloseTo(0.25, 5);
  });

  it("clamps scores away from 0 and 100", () => {
    expect(clampPredictionScore(-10)).toBe(PREDICTION_SCORE_FLOOR);
    expect(clampPredictionScore(3)).toBe(3);
    expect(clampPredictionScore(95)).toBe(95);
    expect(clampPredictionScore(140)).toBe(PREDICTION_SCORE_CEILING);
  });

  it("skips touring acts and scores quiet active + reunion acts", () => {
    expect(isPredictionEligible(sampleOasisArtist, "touring")).toBe(false);
    expect(isPredictionEligible(sampleOasisArtist, "quiet")).toBe(true);
    expect(isPredictionEligible(sampleFloydArtist, "quiet")).toBe(true);
  });

  it("raises heat and corroboration when independent major outlets pile on", () => {
    const lonely = [
      signal({
        id: "a",
        title: "Gilmour hints at more dates",
        credibility: 70,
        publishedAt: "2026-12-20T00:00:00.000Z",
        sourceName: "NME",
      }),
    ];
    const stacked = [
      ...lonely,
      signal({
        id: "b",
        title: "Gilmour tour talk gathers pace",
        credibility: 70,
        publishedAt: "2026-12-18T00:00:00.000Z",
        sourceName: "Rolling Stone",
        sourceUrl: "https://www.rollingstone.com/example",
      }),
      signal({
        id: "c",
        title: "Promoter floats Gilmour run",
        credibility: 75,
        publishedAt: "2026-12-15T00:00:00.000Z",
        sourceName: "Live Nation",
        sourceUrl: "https://www.livenation.com/example",
        breakdown: {
          sourceKind: "regional_promoter",
          base: 75,
          boosts: [],
          penalties: [],
          corroboration: 0,
          total: 75,
        },
      }),
    ];

    expect(signalHeatScore(stacked, now)).toBeGreaterThan(signalHeatScore(lonely, now));

    const low = computeActPrediction({
      artist: { ...sampleOasisArtist, id: "david-gilmour", name: "David Gilmour", watchType: "active" },
      status: "quiet",
      signals: lonely,
      lastPlayed: sampleQuietRecord.lastPlayed,
      lastUsShow: sampleQuietRecord.lastUsShow,
      now,
    });
    const high = computeActPrediction({
      artist: { ...sampleOasisArtist, id: "david-gilmour", name: "David Gilmour", watchType: "active" },
      status: "quiet",
      signals: stacked,
      lastPlayed: sampleQuietRecord.lastPlayed,
      lastUsShow: sampleQuietRecord.lastUsShow,
      now,
    });

    expect(low?.score).toBeGreaterThanOrEqual(PREDICTION_SCORE_FLOOR);
    expect(high?.score).toBeGreaterThan(low!.score);
    expect(high?.inputs.corroborationBonus).toBeGreaterThan(low!.inputs.corroborationBonus);
    expect(high?.why).toMatch(/major outlet/);
  });

  it("applies a retirement or never-again penalty", () => {
    const denial = [
      signal({
        id: "deny",
        title: "Robert Plant says Led Zeppelin reunion was always a one-off and will not reunite",
        credibility: 70,
        publishedAt: "2026-12-01T00:00:00.000Z",
        sourceName: "Gold Radio",
        sourceUrl: "https://www.goldradio.com/example",
      }),
    ];
    const penalty = retirementPenaltyFor(
      "reunion",
      denial,
      {
        date: "2007-12-10",
        venue: "O2",
        city: "London",
        country: "UK",
        countryCode: "GB",
        sourceName: "Wikipedia",
        sourceUrl: "https://en.wikipedia.org/wiki/Ahmet_Ertegun_Tribute_Concert",
        note: "One-off reunion show.",
      },
      {
        date: "1988-05-14",
        venue: "Madison Square Garden",
        city: "New York, NY",
        country: "United States",
        countryCode: "US",
        sourceName: "Wikipedia",
        sourceUrl: "https://en.wikipedia.org/wiki/Led_Zeppelin",
        note: "Atlantic Records 40th anniversary.",
      },
      now,
    );
    expect(penalty).toBeGreaterThanOrEqual(20);

    const scored = computeActPrediction({
      artist: sampleFloydArtist,
      status: "quiet",
      signals: denial,
      lastPlayed: {
        date: "2005-07-02",
        venue: "Hyde Park",
        city: "London",
        country: "UK",
        countryCode: "GB",
        sourceName: "Wikipedia",
        sourceUrl: "https://en.wikipedia.org/wiki/Live_8",
        note: "Live 8 reunion.",
      },
      lastUsShow: sampleQuietRecord.lastUsShow,
      now,
    });
    expect(scored?.inputs.retirementPenalty).toBeGreaterThanOrEqual(20);
    expect(scored?.score).toBeLessThanOrEqual(40);
  });

  it("stays stable when signal credibility jitters by a couple of points", () => {
    const baseSignals = [
      signal({
        id: "1",
        title: "Knopfler open to selected dates",
        credibility: 70,
        publishedAt: "2026-11-01T00:00:00.000Z",
      }),
      signal({
        id: "2",
        title: "Knopfler tour chatter returns",
        credibility: 70,
        publishedAt: "2026-10-20T00:00:00.000Z",
        sourceName: "Louder",
        sourceUrl: "https://www.loudersound.com/example",
      }),
    ];
    const jittered = baseSignals.map((item, index) =>
      index === 0 ? { ...item, credibility: item.credibility + 2 } : item,
    );

    const artist = { ...sampleOasisArtist, id: "mark-knopfler", name: "Mark Knopfler", watchType: "active" as const };
    const lastPlayed = {
      date: "2019-07-22",
      venue: "Berlin",
      city: "Berlin",
      country: "Germany",
      countryCode: "DE" as const,
      sourceName: "Setlist.fm",
      sourceUrl: "https://www.setlist.fm/example",
      note: "Down the Road Wherever Tour.",
    };
    const a = computeActPrediction({
      artist,
      status: "quiet",
      signals: baseSignals,
      lastPlayed,
      lastUsShow: sampleQuietRecord.lastUsShow,
      now,
    });
    const b = computeActPrediction({
      artist,
      status: "quiet",
      signals: jittered,
      lastPlayed,
      lastUsShow: sampleQuietRecord.lastUsShow,
      now,
    });
    expect(Math.abs((a?.score ?? 0) - (b?.score ?? 0))).toBeLessThanOrEqual(2);
  });

  it("uses a lower reunion base rate after decades of silence", () => {
    expect(baseRateFromLastShow("active", 100)).toBeGreaterThan(baseRateFromLastShow("reunion", 100));
    expect(baseRateFromLastShow("reunion", 12_000)).toBe(5);
    expect(baseRateFromLastShow("active", 100)).toBe(32);
  });
});

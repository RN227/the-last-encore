import { describe, expect, it } from "vitest";
import { sampleFloydArtist, sampleOasisArtist, sampleQuietRecord } from "./fixtures/sample-board";
import {
  baseRateFromLastShow,
  classifySignalRegion,
  clampPredictionScore,
  computeBandPrediction,
  computeRegionalPrediction,
  PREDICTION_HALF_LIFE_DAYS,
  PREDICTION_SCORE_CEILING,
  PREDICTION_SCORE_FLOOR,
  capitalizeReason,
  predictionAriaLabel,
  predictionBoardChipLine,
  predictionColumnQuestion,
  predictionEstimateRows,
  predictionForBoardRegion,
  recencyDecay,
  signalsForScope,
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
  it("classifies signal regions from places, venues, and tour wording", () => {
    expect(classifySignalRegion("Metallica announce 2027 North American tour dates")).toBe("us");
    expect(classifySignalRegion("Metallica to Return to North America for More M72 Tour Dates")).toBe("us");
    expect(classifySignalRegion("Metallica: Life Burns Faster at Sphere, Las Vegas")).toBe("us");
    expect(classifySignalRegion("Oasis add more UK and Ireland stadium dates")).toBe("europe");
    expect(classifySignalRegion("Plant returns to Wembley and Hyde Park")).toBe("europe");
    expect(classifySignalRegion("Band plots a world tour for 2028")).toBe("global");
    expect(classifySignalRegion("Interview about songwriting and legacy")).toBe("global");
    expect(classifySignalRegion("US and European stadium run announced together")).toBe("global");
  });

  it("uses region + global signals for a regional score and excludes the other region", () => {
    const signals = [
      signal({
        id: "us",
        title: "Metallica Announce 2027 North American Tour Dates",
        credibility: 88,
        publishedAt: "2026-09-25T07:00:00.000Z",
        sourceName: "Consequence",
      }),
      signal({
        id: "eu",
        title: "Metallica tease European stadium return",
        credibility: 70,
        publishedAt: "2026-12-01T00:00:00.000Z",
        sourceName: "NME",
      }),
      signal({
        id: "global",
        title: "Metallica discuss the next album cycle",
        credibility: 70,
        publishedAt: "2026-11-15T00:00:00.000Z",
        sourceName: "Rolling Stone",
        sourceUrl: "https://www.rollingstone.com/example",
      }),
    ];

    expect(signalsForScope(signals, "europe").map((item) => item.id).sort()).toEqual(["eu", "global"]);
    expect(signalsForScope(signals, "us").map((item) => item.id).sort()).toEqual(["global", "us"]);
  });

  it("uses a 45-day half-life and clamps away from certainty", () => {
    expect(PREDICTION_HALF_LIFE_DAYS).toBe(45);
    expect(recencyDecay(45)).toBeCloseTo(0.5, 5);
    expect(clampPredictionScore(-4)).toBe(PREDICTION_SCORE_FLOOR);
    expect(clampPredictionScore(120)).toBe(PREDICTION_SCORE_CEILING);
  });

  it("always names press inputs in the why line, including zeros", () => {
    const artist = { ...sampleOasisArtist, id: "david-gilmour", name: "David Gilmour", watchType: "active" as const };
    const scored = computeRegionalPrediction({
      artist,
      scope: "europe",
      signals: [],
      lastPlayed: sampleQuietRecord.lastPlayed,
      lastUsShow: sampleQuietRecord.lastUsShow,
      now,
    });
    expect(scored.why).toMatch(/^No Europe-relevant major press recently ·/);
    expect(scored.why).toMatch(/last show/);
  });

  it("gives reunion acts a global score and active acts region scores that skip on-tour regions", () => {
    const reunion = computeBandPrediction({
      artist: sampleFloydArtist,
      status: "quiet",
      signals: [
        signal({
          id: "deny",
          title: "Plant says Led Zeppelin reunion will not reunite again",
          credibility: 70,
          publishedAt: "2026-12-01T00:00:00.000Z",
        }),
      ],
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
      upcoming: [],
      upcomingUs: [],
      now,
    });
    expect(reunion?.global).not.toBeNull();
    expect(reunion?.europe).toBeNull();
    expect(reunion?.us).toBeNull();
    expect(predictionForBoardRegion(reunion, "europe", "reunion")?.scope).toBe("global");
    expect(predictionForBoardRegion(reunion, "us", "reunion")?.score).toBe(reunion?.global?.score);

    const metallica = computeBandPrediction({
      artist: { ...sampleOasisArtist, id: "metallica", name: "Metallica", watchType: "active" },
      status: "quiet",
      signals: [
        signal({
          id: "na",
          title: "Metallica Announce 2027 North American Tour Dates with Limp Bizkit",
          credibility: 88,
          publishedAt: "2026-09-25T07:00:00.000Z",
          sourceName: "Consequence",
        }),
      ],
      lastPlayed: {
        date: "2026-07-05",
        venue: "London Stadium",
        city: "London",
        country: "UK",
        countryCode: "GB",
        sourceName: "Metallica",
        sourceUrl: "https://www.metallica.com/tour/",
        note: "M72 Europe.",
      },
      lastUsShow: {
        date: "2026-11-21",
        venue: "Mohegan Sun Arena",
        city: "Uncasville, CT",
        country: "United States",
        countryCode: "US",
        sourceName: "Metallica",
        sourceUrl: "https://www.metallica.com/",
        note: "US show.",
      },
      upcoming: [],
      upcomingUs: [{ id: "x" }] as never[],
      now,
    });

    expect(metallica?.us).toBeNull();
    expect(metallica?.europe).not.toBeNull();
    expect(metallica?.europe?.why).toMatch(/No Europe-relevant major press recently/);
    expect(metallica?.europe?.inputs.signalCountUsed).toBe(0);
    expect(predictionForBoardRegion(metallica, "europe", "active")?.score).toBe(metallica?.europe?.score);
    expect(predictionForBoardRegion(metallica, "us", "active")).toBeNull();
  });

  it("prefers the regional last show for base rate when available", () => {
    const artist = { ...sampleOasisArtist, id: "roger-waters", name: "Roger Waters", watchType: "active" as const };
    const europe = computeRegionalPrediction({
      artist,
      scope: "europe",
      signals: [],
      lastPlayed: {
        date: "2023-06-10",
        venue: "Amsterdam",
        city: "Amsterdam",
        country: "Netherlands",
        countryCode: "NL",
        sourceName: "Setlist.fm",
        sourceUrl: "https://www.setlist.fm/example",
        note: "EU show.",
      },
      lastUsShow: {
        date: "2026-11-22",
        venue: "Arena",
        city: "Chicago, IL",
        country: "United States",
        countryCode: "US",
        sourceName: "Setlist.fm",
        sourceUrl: "https://www.setlist.fm/example",
        note: "US show.",
      },
      now,
    });
    const us = computeRegionalPrediction({
      artist,
      scope: "us",
      signals: [],
      lastPlayed: europe.inputs.lastShowDaysAgo != null ? {
        date: "2023-06-10",
        venue: "Amsterdam",
        city: "Amsterdam",
        country: "Netherlands",
        countryCode: "NL",
        sourceName: "Setlist.fm",
        sourceUrl: "https://www.setlist.fm/example",
        note: "EU show.",
      } : null,
      lastUsShow: {
        date: "2026-11-22",
        venue: "Arena",
        city: "Chicago, IL",
        country: "United States",
        countryCode: "US",
        sourceName: "Setlist.fm",
        sourceUrl: "https://www.setlist.fm/example",
        note: "US show.",
      },
      now,
    });

    expect(europe.inputs.lastShowDaysAgo).toBeGreaterThan(us.inputs.lastShowDaysAgo!);
    expect(us.inputs.baseRate).toBeGreaterThan(europe.inputs.baseRate);
  });

  it("keeps reunion base rates lower after long silence", () => {
    expect(baseRateFromLastShow("reunion", 12_000)).toBe(5);
    expect(baseRateFromLastShow("active", 100)).toBe(32);
  });

  it("formats board chip lines and accessible Est. labels", () => {
    const both = [
      { scope: "europe" as const, score: 3 },
      { scope: "us" as const, score: 3 },
    ] as never[];
    expect(predictionBoardChipLine(both)).toBe("Est. EU 3% · US 3%");
    expect(predictionBoardChipLine([{ scope: "global", score: 9 } as never])).toBe("Est. 9%");
    expect(predictionBoardChipLine([{ scope: "europe", score: 34 } as never])).toBe("Est. EU 34%");
    expect(predictionAriaLabel(both)).toBe(
      "Our estimate: Europe tour 3%, US tour 3%. See how we score it",
    );
    expect(predictionAriaLabel([{ scope: "global", score: 9 } as never])).toBe(
      "Our estimate: reunion 9%. See how we score it",
    );
    expect(predictionColumnQuestion("europe")).toBe("Tour announced in the next 12 months");
    expect(predictionColumnQuestion("global")).toBe("Reunion announced in the next 12 months");
    expect(capitalizeReason("last show 7 years ago")).toBe("Last show 7 years ago");
    expect(capitalizeReason("History notes retirement")).toBe("History notes retirement");
  });

  it("lists estimate rows for both regions and skips touring nulls", () => {
    const reunion = computeBandPrediction({
      artist: sampleFloydArtist,
      status: "quiet",
      signals: [],
      lastPlayed: sampleQuietRecord.lastPlayed,
      lastUsShow: sampleQuietRecord.lastUsShow,
      upcoming: [],
      upcomingUs: [],
      now,
    });
    expect(predictionEstimateRows(reunion, "reunion")).toHaveLength(1);
    expect(predictionEstimateRows(reunion, "reunion")[0]?.scope).toBe("global");

    const both = computeBandPrediction({
      artist: { ...sampleOasisArtist, watchType: "active" },
      status: "quiet",
      signals: [],
      lastPlayed: sampleQuietRecord.lastPlayed,
      lastUsShow: sampleQuietRecord.lastUsShow,
      upcoming: [],
      upcomingUs: [],
      now,
    });
    expect(predictionEstimateRows(both, "active").map((row) => row.scope)).toEqual(["europe", "us"]);

    const euOnly = computeBandPrediction({
      artist: { ...sampleOasisArtist, id: "metallica", name: "Metallica", watchType: "active" },
      status: "touring",
      signals: [],
      lastPlayed: sampleQuietRecord.lastPlayed,
      lastUsShow: sampleQuietRecord.lastUsShow,
      upcoming: [{ id: "eu" }] as never[],
      upcomingUs: [],
      now,
    });
    expect(predictionEstimateRows(euOnly, "active").map((row) => row.scope)).toEqual(["us"]);
  });
});

import { describe, expect, it } from "vitest";
import { getArtistById } from "../src/lib/artists";
import {
  boardCards,
  datesSectionTitle,
  formatMastheadKicker,
  getBandRecord,
  otherRegionJump,
  parseBoardRegion,
  regionHref,
  statusForRegion,
} from "../src/lib/board";
import {
  sampleMetallicaRecord,
  sampleOasisRecord,
  samplePlantRecord,
  sampleRegionCards,
  sampleUsRegionCards,
} from "./fixtures/sample-board";

describe("US region board", () => {
  it("parses the shareable US query and keeps EU + UK as the default", () => {
    expect(parseBoardRegion(undefined)).toBe("europe");
    expect(parseBoardRegion("us")).toBe("us");
    expect(parseBoardRegion("asia")).toBe("europe");
    expect(regionHref("/", "us")).toBe("/?region=us");
    expect(regionHref("/band/metallica", "us")).toBe("/band/metallica?region=us");
    expect(regionHref("/band/metallica", "europe")).toBe("/band/metallica");
  });

  it("computes per-region touring status and masthead counts from fixtures", () => {
    expect(formatMastheadKicker(sampleRegionCards)).toBe("2 ON TOUR · 5 DATES IN 2027");
    expect(formatMastheadKicker(sampleUsRegionCards)).toBe("2 ON TOUR · 8 DATES IN 2027");

    const artistOasis = getArtistById("oasis")!;
    const artistMetallica = getArtistById("metallica")!;
    const artistPlant = getArtistById("robert-plant")!;

    expect(statusForRegion(artistOasis, sampleOasisRecord, "europe")).toBe("touring");
    expect(statusForRegion(artistOasis, sampleOasisRecord, "us")).toBe("touring");
    expect(statusForRegion(artistMetallica, sampleMetallicaRecord, "europe")).toBe("quiet");
    expect(statusForRegion(artistMetallica, sampleMetallicaRecord, "us")).toBe("touring");
    expect(statusForRegion(artistPlant, samplePlantRecord, "us")).toBe("quiet");
    expect(sampleOasisRecord.upcomingUs[0]).toMatchObject({
      date: "2027-08-10",
      city: "Foxborough, MA",
      venue: "Gillette Stadium",
    });
    expect(sampleMetallicaRecord.upcomingUs[0]).toMatchObject({
      date: "2027-01-28",
      city: "Las Vegas, NV",
      venue: "Sphere",
    });
  });

  it("shows the other live region when a band is quiet in the selected region", () => {
    expect(otherRegionJump(sampleMetallicaRecord, "europe")?.label).toBe("5 verified dates in US →");
    expect(otherRegionJump(samplePlantRecord, "us")?.label).toBe("3 verified dates in EU + UK →");
    expect(datesSectionTitle("metallica", "touring", "us")).toBe("Life Burns Faster (Sphere) & M72 World Tour");
    expect(datesSectionTitle("oasis", "touring", "us")).toBe("Live '27");
    expect(datesSectionTitle("metallica", "quiet", "europe")).toBe("Tour dates");
  });

  it("keeps live region boards structurally consistent without locking counts", () => {
    const europe = boardCards("europe");
    const us = boardCards("us");
    expect(europe).toHaveLength(11);
    expect(us).toHaveLength(11);
    expect(us.filter((card) => card.artist.watchType === "reunion")).toHaveLength(3);

    const liveMetallica = getBandRecord("metallica")!;
    const livePlant = getBandRecord("robert-plant")!;
    const artistMetallica = getArtistById("metallica")!;
    const artistPlant = getArtistById("robert-plant")!;

    if (liveMetallica.upcomingUs.length > 0) {
      expect(statusForRegion(artistMetallica, liveMetallica, "us")).toBe("touring");
      expect(otherRegionJump(liveMetallica, "europe")?.label).toContain("US");
    }
    if (livePlant.upcoming.length > 0) {
      expect(statusForRegion(artistPlant, livePlant, "europe")).toBe("touring");
      expect(otherRegionJump(livePlant, "us")?.label).toContain("EU + UK");
    }
  });
});

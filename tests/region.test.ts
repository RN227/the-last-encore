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

describe("US region board", () => {
  it("parses the shareable US query and keeps EU + UK as the default", () => {
    expect(parseBoardRegion(undefined)).toBe("europe");
    expect(parseBoardRegion("us")).toBe("us");
    expect(parseBoardRegion("asia")).toBe("europe");
    expect(regionHref("/", "us")).toBe("/?region=us");
    expect(regionHref("/band/metallica", "us")).toBe("/band/metallica?region=us");
    expect(regionHref("/band/metallica", "europe")).toBe("/band/metallica");
  });

  it("computes per-region touring status and masthead counts from that region's dates", () => {
    const europe = boardCards("europe");
    const us = boardCards("us");
    const europeById = Object.fromEntries(europe.map((card) => [card.artist.id, card]));
    const usById = Object.fromEntries(us.map((card) => [card.artist.id, card]));

    expect(formatMastheadKicker(europe)).toBe("3 ON TOUR · 59 DATES IN 2027");
    expect(formatMastheadKicker(us)).toBe("2 ON TOUR · 29 DATES IN 2027");

    expect(europeById.oasis.status).toBe("touring");
    expect(europeById["robert-plant"].status).toBe("touring");
    expect(europeById["eric-clapton"].status).toBe("touring");
    expect(europeById.metallica.status).toBe("quiet");

    expect(usById.metallica.status).toBe("touring");
    expect(usById.oasis.status).toBe("touring");
    expect(usById["robert-plant"].status).toBe("quiet");
    expect(usById["eric-clapton"].status).toBe("quiet");
    expect(us.filter((card) => card.artist.watchType === "active" && card.status === "quiet").map((card) => card.artist.id)).toEqual([
      "robert-plant",
      "eric-clapton",
      "mark-knopfler",
      "david-gilmour",
      "roger-waters",
      "guns-n-roses",
    ]);
    expect(us.filter((card) => card.artist.watchType === "reunion")).toHaveLength(3);

    expect(usById.metallica.dates).toHaveLength(23);
    expect(usById.metallica.dates[0]).toMatchObject({
      date: "2027-01-28",
      city: "Las Vegas, NV",
      venue: "Sphere",
    });
    expect(usById.oasis.dates).toHaveLength(6);
    expect(usById.oasis.dates[0]).toMatchObject({
      date: "2027-08-10",
      city: "Foxborough, MA",
      venue: "Gillette Stadium",
    });
    expect(us.reduce((sum, card) => sum + card.dates.length, 0)).toBe(29);
  });

  it("shows the other live region when a band is quiet in the selected region", () => {
    const metallica = getBandRecord("metallica")!;
    const plant = getBandRecord("robert-plant")!;
    const artistMetallica = getArtistById("metallica")!;
    const artistPlant = getArtistById("robert-plant")!;

    expect(statusForRegion(artistMetallica, metallica, "europe")).toBe("quiet");
    expect(otherRegionJump(metallica, "europe")?.label).toBe("23 verified dates in US →");
    expect(statusForRegion(artistPlant, plant, "us")).toBe("quiet");
    expect(otherRegionJump(plant, "us")?.label).toBe("14 verified dates in EU + UK →");
    expect(datesSectionTitle("metallica", "touring", "us")).toBe("Life Burns Faster (Sphere) & M72 World Tour");
    expect(datesSectionTitle("oasis", "touring", "us")).toBe("Live '27");
    expect(datesSectionTitle("metallica", "quiet", "europe")).toBe("Tour dates");
  });
});

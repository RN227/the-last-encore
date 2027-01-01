import { describe, expect, it } from "vitest";
import {
  boardCards,
  datesSectionTitle,
  formatLastEuropeanCard,
  formatMastheadKicker,
  formatUpcomingDateCount,
  loadBoard,
  verifiedTourName,
} from "../src/lib/board";
import {
  sampleOasisRecord,
  samplePlantRecord,
  sampleRegionCards,
} from "./fixtures/sample-board";

describe("live board invariants", () => {
  const board = loadBoard();
  const byId = Object.fromEntries(board.bands.map((band) => [band.artistId, band]));

  it("stores all eleven acts with verified last shows", () => {
    expect(board.bands.map((band) => band.artistId)).toEqual([
      "oasis",
      "robert-plant",
      "eric-clapton",
      "mark-knopfler",
      "david-gilmour",
      "roger-waters",
      "metallica",
      "guns-n-roses",
      "dire-straits",
      "pink-floyd",
      "led-zeppelin",
    ]);
    for (const band of board.bands) {
      expect(band.lastPlayed).not.toBeNull();
      expect(band.lastUsShow.countryCode).toBe("US");
      if (band.upcoming.length > 0) {
        expect(["touring", "on_sale"]).toContain(band.status);
      }
    }
  });

  it("keeps curated last-show anchors independent of scan counts", () => {
    expect(byId["guns-n-roses"].lastPlayed).toMatchObject({
      date: "2026-07-03",
      venue: "Accor Arena",
      city: "Paris",
      countryCode: "FR",
    });
    expect(byId["pink-floyd"].lastPlayed).toMatchObject({
      date: "2005-07-02",
      venue: "Hyde Park (Live 8)",
      city: "London",
    });
    expect(byId["led-zeppelin"].lastPlayed).toMatchObject({
      date: "2007-12-10",
      venue: "The O2 Arena",
      city: "London",
    });
    expect(byId["david-gilmour"].lastPlayed).toMatchObject({
      date: "2024-10-15",
      venue: "Royal Albert Hall",
      city: "London",
    });
    expect(formatLastEuropeanCard(byId["guns-n-roses"].lastPlayed!.date, byId["guns-n-roses"].lastPlayed!.city)).toBe(
      "Last EU · Jul 2026, Paris",
    );
    expect(formatLastEuropeanCard(byId["david-gilmour"].lastPlayed!.date, byId["david-gilmour"].lastPlayed!.city)).toBe(
      "Last EU · Oct 2024, London",
    );
    expect(byId.oasis.upcomingUs.length).toBeGreaterThan(0);
    expect(byId.metallica.upcomingUs.length).toBeGreaterThan(0);
    expect(boardCards().some((card) => card.status === "touring" || card.status === "on_sale")).toBe(true);
  });
});

describe("board copy helpers with fixed fixtures", () => {
  it("formats date counts and masthead kickers from supplied rows", () => {
    expect(formatUpcomingDateCount(sampleOasisRecord.upcoming)).toBe("2 dates in 2027");
    expect(formatUpcomingDateCount(samplePlantRecord.upcoming)).toBe("3 dates in 2027");
    expect(formatUpcomingDateCount([{ date: "2027-05-21" }])).toBe("1 date in 2027");
    expect(formatMastheadKicker(sampleRegionCards)).toBe("2 ON TOUR · 5 DATES IN 2027");
  });

  it("maps verified tour names from status, not live counts", () => {
    expect(verifiedTourName("oasis", "touring")).toBe("Live '27");
    expect(verifiedTourName("robert-plant", "touring")).toBe("Robert Plant and Saving Grace");
    expect(verifiedTourName("eric-clapton", "touring")).toBe("European Tour 2027");
    expect(verifiedTourName("david-gilmour", "quiet")).toBeNull();
    expect(verifiedTourName("pink-floyd", "quiet")).toBeNull();
    expect(datesSectionTitle("oasis", "touring")).toBe("Live '27");
    expect(datesSectionTitle("robert-plant", "touring")).toBe("Robert Plant and Saving Grace");
    expect(datesSectionTitle("eric-clapton", "touring")).toBe("European Tour 2027");
    expect(datesSectionTitle("david-gilmour", "quiet")).toBe("Tour dates");
    expect(datesSectionTitle("unknown-act", "touring")).toBe("Tour dates");
  });
});

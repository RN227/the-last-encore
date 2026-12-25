import { describe, expect, it } from "vitest";
import {
  boardCards,
  formatLastEuropeanCard,
  formatMastheadKicker,
  formatUpcomingDateCount,
  datesSectionTitle,
  loadBoard,
  verifiedTourName,
} from "../src/lib/board";

describe("24 Dec 2026 verified board baseline", () => {
  const board = loadBoard();

  it("stores all eleven acts", () => {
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
  });

  it("keeps the locked European date counts and next shows", () => {
    const byId = Object.fromEntries(board.bands.map((band) => [band.artistId, band]));
    expect(byId.oasis.status).toBe("touring");
    expect(byId.oasis.upcoming).toHaveLength(36);
    expect(byId.oasis.upcoming[0]).toMatchObject({
      date: "2027-05-21",
      city: "Glasgow",
      venue: "Celtic Park",
    });

    expect(byId["robert-plant"].status).toBe("touring");
    expect(byId["robert-plant"].upcoming).toHaveLength(14);
    expect(byId["robert-plant"].upcoming[0]).toMatchObject({
      date: "2027-06-19",
      city: "London",
      venue: "Hampton Court Palace",
    });

    expect(byId["eric-clapton"].status).toBe("touring");
    expect(byId["eric-clapton"].upcoming.map((concert) => [concert.date, concert.city, concert.venue])).toEqual([
      ["2027-05-05", "Zagreb", "Arena Zagreb"],
      ["2027-05-07", "Sofia", "Arena 8888 Sofia"],
      ["2027-05-10", "Budapest", "MVM Dome"],
      ["2027-05-12", "Łódź", "Atlas Arena"],
      ["2027-05-17", "Birmingham", "bp pulse LIVE"],
      ["2027-05-20", "London", "Royal Albert Hall"],
      ["2027-05-21", "London", "Royal Albert Hall"],
      ["2027-05-23", "London", "Royal Albert Hall"],
      ["2027-05-24", "London", "Royal Albert Hall"],
    ]);

    for (const id of [
      "mark-knopfler",
      "david-gilmour",
      "roger-waters",
      "metallica",
      "guns-n-roses",
      "dire-straits",
      "pink-floyd",
      "led-zeppelin",
    ]) {
      expect(byId[id].status).toBe("quiet");
      expect(byId[id].upcoming).toHaveLength(0);
      expect(byId[id].lastPlayed).not.toBeNull();
    }

    expect(byId["guns-n-roses"].lastPlayed).toMatchObject({
      date: "2026-07-03",
      venue: "Accor Arena",
      city: "Paris",
      country: "France",
      countryCode: "FR",
      sourceUrl: "https://gunsnroses.com/pages/tour-past-dates",
    });
    expect(byId["guns-n-roses"].signals[0]?.credibility).toBeLessThan(70);
    expect(formatLastEuropeanCard(byId["guns-n-roses"].lastPlayed!.date, byId["guns-n-roses"].lastPlayed!.city)).toBe(
      "Last EU · Jul 2026, Paris",
    );

    expect(formatLastEuropeanCard(byId["david-gilmour"].lastPlayed!.date, byId["david-gilmour"].lastPlayed!.city)).toBe(
      "Last EU · Oct 2024, London",
    );
    expect(formatLastEuropeanCard(byId["led-zeppelin"].lastPlayed!.date, byId["led-zeppelin"].lastPlayed!.city)).toBe(
      "Last EU · Dec 2007, London",
    );
    expect(byId["pink-floyd"].lastPlayed).toMatchObject({
      date: "2005-07-02",
      venue: "Hyde Park (Live 8)",
      city: "London",
      country: "England, UK",
      sourceUrl: "https://en.wikipedia.org/wiki/Live_8_concert,_London",
    });
    expect(byId["led-zeppelin"].lastPlayed).toMatchObject({
      date: "2007-12-10",
      venue: "The O2 Arena",
      city: "London",
      country: "England, UK",
      sourceUrl: "https://en.wikipedia.org/wiki/Ahmet_Ertegun_Tribute_Concert",
    });
    expect(byId["david-gilmour"].lastPlayed).toMatchObject({
      date: "2024-10-15",
      venue: "Royal Albert Hall",
      city: "London",
      country: "England, UK",
    });

    expect(formatUpcomingDateCount(byId.oasis.upcoming)).toBe("36 dates in 2027");
    expect(formatUpcomingDateCount(byId["robert-plant"].upcoming)).toBe("14 dates in 2027");
    expect(formatUpcomingDateCount(byId["eric-clapton"].upcoming)).toBe("9 dates in 2027");
    expect(formatUpcomingDateCount([{ date: "2027-05-21" }])).toBe("1 date in 2027");
    expect(formatMastheadKicker(boardCards())).toBe("3 ON TOUR · 59 DATES IN 2027");
    expect(verifiedTourName("oasis", byId.oasis.status)).toBe("Live '27");
    expect(verifiedTourName("robert-plant", byId["robert-plant"].status)).toBe("Robert Plant and Saving Grace");
    expect(verifiedTourName("eric-clapton", byId["eric-clapton"].status)).toBe("European Tour 2027");
    expect(verifiedTourName("david-gilmour", byId["david-gilmour"].status)).toBeNull();
    expect(verifiedTourName("pink-floyd", byId["pink-floyd"].status)).toBeNull();
    expect(datesSectionTitle("oasis", byId.oasis.status)).toBe("Live '27");
    expect(datesSectionTitle("robert-plant", byId["robert-plant"].status)).toBe("Robert Plant and Saving Grace");
    expect(datesSectionTitle("eric-clapton", byId["eric-clapton"].status)).toBe("European Tour 2027");
    expect(datesSectionTitle("david-gilmour", byId["david-gilmour"].status)).toBe("Tour dates");
    expect(datesSectionTitle("oasis", "touring")).toBe("Live '27");
    expect(datesSectionTitle("unknown-act", "touring")).toBe("Tour dates");
    expect(byId.oasis.upcomingUs).toHaveLength(6);
    expect(byId.metallica.upcomingUs).toHaveLength(23);
  });
});

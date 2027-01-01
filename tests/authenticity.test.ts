import { describe, expect, it } from "vitest";
import {
  canonicalConcertKey,
  carryDisplayNamesFromPrevious,
  carrySoldOutFromPrevious,
  corroboratedRumour,
  credibilityBand,
  dedupeConcertsByCanonicalKey,
  isTributeListing,
  mergeConcertsByDate,
  needsCapacityReview,
  normalizeCity,
  reconcileUsDatesAfterTicketmasterScan,
  RUMOUR_THRESHOLD,
  ticketmasterAttractionPinned,
  ticketUrlRank,
} from "../src/lib/authenticity";
import { getArtistById } from "../src/lib/artists";
import { parseClaptonTourEvents } from "../src/lib/dates";
import type { Concert, Signal } from "../src/lib/schema";
import { deriveStatus } from "../src/lib/status";
import { mapTicketmasterEvents } from "../src/lib/ticketmaster";

function concert(partial: Partial<Concert> & Pick<Concert, "date" | "city" | "venue">): Concert {
  return {
    id: `${partial.date}-${partial.city}`,
    countryCode: "DE",
    ticketUrl: "https://ericclapton.com/pages/tour",
    sourceName: "Eric Clapton official tour page",
    sourceUrl: "https://ericclapton.com/pages/tour",
    onSaleAt: null,
    soldOut: false,
    ...partial,
  };
}

function signal(partial: Partial<Signal> & Pick<Signal, "title" | "sourceName" | "credibility">): Signal {
  return {
    id: partial.title,
    sourceUrl: "https://www.nme.com/news/example",
    publishedAt: "2026-12-01T00:00:00.000Z",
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

describe("4-stage authenticity engine", () => {
  it("pins Ticketmaster listings to configured attraction ids", () => {
    const oasis = getArtistById("oasis")!;
    expect(ticketmasterAttractionPinned(["K8vZ917"], { ...oasis, ticketmasterAttractionId: null })).toBe(false);
    expect(
      ticketmasterAttractionPinned(["K8vZ917"], { ...oasis, ticketmasterAttractionId: "K8vZ917" }),
    ).toBe(true);

    const pinned = { ...oasis, ticketmasterAttractionId: "K8vZ917" };
    const mapped = mapTicketmasterEvents(
      [
        {
          name: "Oasis Live 27",
          url: "https://www.ticketmaster.co.uk/oasis",
          dates: { start: { localDate: "2027-05-21" } },
          _embedded: {
            attractions: [{ id: "K8vZ917", name: "Oasis" }],
            venues: [{ name: "Celtic Park", city: { name: "Glasgow" }, country: { countryCode: "GB" }, capacity: 60000 }],
          },
        },
        {
          name: "Oasis tribute night",
          url: "https://www.ticketmaster.co.uk/tribute",
          dates: { start: { localDate: "2027-05-22" } },
          _embedded: {
            attractions: [{ id: "K8vZ917", name: "Oasis" }],
            venues: [{ name: "Small Club", city: { name: "Glasgow" }, country: { countryCode: "GB" }, capacity: 400 }],
          },
        },
        {
          name: "Wrong attraction",
          url: "https://www.ticketmaster.co.uk/other",
          dates: { start: { localDate: "2027-05-23" } },
          _embedded: {
            attractions: [{ id: "OTHER", name: "Oasis" }],
            venues: [{ name: "Celtic Park", city: { name: "Glasgow" }, country: { countryCode: "GB" }, capacity: 60000 }],
          },
        },
      ],
      pinned,
    );
    expect(mapped).toHaveLength(1);
    expect(mapped[0]).toMatchObject({ date: "2027-05-21", venue: "Celtic Park", city: "Glasgow" });
  });

  it("hard-rejects tribute listings and protects Saving Grace", () => {
    const plant = getArtistById("robert-plant")!;
    const floyd = getArtistById("pink-floyd")!;
    expect(isTributeListing("Brit Floyd tribute band announces UK tour", floyd)).toBe(true);
    expect(isTributeListing("Candlelight: Tribute to Pink Floyd", floyd)).toBe(true);
    expect(isTributeListing("Roger Waters Presents LEGACY live in Manchester", getArtistById("roger-waters")!)).toBe(
      true,
    );
    expect(isTributeListing("Roger Waters Presents LEGACY live in London", floyd)).toBe(true);
    expect(isTributeListing("Orchestra plays Metallica", getArtistById("metallica")!)).toBe(true);
    expect(isTributeListing("Robert Plant and Saving Grace announce 2027 dates", plant)).toBe(false);
    expect(needsCapacityReview(800)).toBe(true);
    expect(needsCapacityReview(18000)).toBe(false);
  });

  it("dedupes concerts with accent and language normalisation", () => {
    expect(normalizeCity("München")).toBe("munich");
    expect(normalizeCity("Łódź")).toBe("lodz");
    const left = concert({ date: "2027-05-17", city: "München", venue: "Olympiahalle" });
    const right = concert({ date: "2027-05-17", city: "Munich", venue: "Olympiahalle" });
    expect(canonicalConcertKey("eric-clapton", left)).toBe(canonicalConcertKey("eric-clapton", right));
    expect(dedupeConcertsByCanonicalKey("eric-clapton", [left, right])).toHaveLength(1);
  });

  it("merges same-night Ticketmaster and official rows onto curated naming with a Ticketmaster link", () => {
    const official = concert({
      date: "2027-09-11",
      city: "Knebworth",
      venue: "Knebworth Park",
      countryCode: "GB",
      ticketUrl: "https://www.oasisinet.com/",
      sourceName: "Oasis official site",
      sourceUrl: "https://www.oasisinet.com/",
      soldOut: true,
    });
    const ticketmaster = concert({
      date: "2027-09-11",
      city: "Stevenage",
      venue: "Knebworth",
      countryCode: "GB",
      ticketUrl: "https://www.ticketmaster.com/event/knebworth",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/knebworth",
      soldOut: false,
      onSale: true,
      onSaleAt: "2026-09-27T06:00:00Z",
      tourName: "Oasis Live '27",
    });

    const merged = mergeConcertsByDate("oasis", [ticketmaster, official]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({
      date: "2027-09-11",
      city: "Knebworth",
      venue: "Knebworth Park",
      sourceName: "Oasis official site",
      ticketUrl: "https://www.ticketmaster.com/event/knebworth",
      soldOut: true,
      onSale: false,
      onSaleAt: "2026-09-27T06:00:00Z",
      tourName: "Oasis Live '27",
    });
  });

  it("keeps official sold-out when Ticketmaster reports the same night as on sale", () => {
    const official = concert({
      date: "2027-05-21",
      city: "Glasgow",
      venue: "Celtic Park",
      countryCode: "GB",
      soldOut: true,
      onSale: false,
      ticketUrl: "https://www.oasisinet.com/",
      sourceName: "Oasis official site",
      sourceUrl: "https://www.oasisinet.com/",
    });
    const ticketmaster = concert({
      date: "2027-05-21",
      city: "Glasgow",
      venue: "Celtic Park",
      countryCode: "GB",
      soldOut: false,
      onSale: true,
      ticketUrl: "https://www.ticketmaster.co.uk/event/celtic",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.co.uk/event/celtic",
    });

    const merged = mergeConcertsByDate("oasis", [ticketmaster, official]);
    expect(merged).toEqual([
      expect.objectContaining({
        city: "Glasgow",
        venue: "Celtic Park",
        soldOut: true,
        onSale: false,
        ticketUrl: "https://www.ticketmaster.co.uk/event/celtic",
        sourceName: "Oasis official site",
      }),
    ]);
  });

  it("does not clear sold-out when Ticketmaster reports the same night as onsale", () => {
    const previous = concert({
      date: "2027-01-28",
      city: "Las Vegas, NV",
      venue: "Sphere",
      countryCode: "US",
      soldOut: true,
      onSale: false,
      ticketUrl: "https://www.ticketmaster.com/event/old",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/old",
    });
    const fresh = concert({
      date: "2027-01-28",
      city: "Las Vegas, NV",
      venue: "Sphere",
      countryCode: "US",
      soldOut: false,
      onSale: true,
      ticketUrl: "https://www.ticketmaster.com/event/new",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/new",
    });

    const carried = carrySoldOutFromPrevious([previous], [fresh]);
    const merged = mergeConcertsByDate("metallica", carried);
    expect(merged).toEqual([
      expect.objectContaining({
        venue: "Sphere",
        soldOut: true,
        onSale: false,
        ticketUrl: "https://www.ticketmaster.com/event/new",
      }),
    ]);
  });

  it("clears sold-out only when an official/partner page marks the night available", () => {
    const previous = concert({
      date: "2027-05-21",
      city: "Glasgow",
      venue: "Celtic Park",
      countryCode: "GB",
      soldOut: true,
      onSale: false,
      ticketUrl: "https://www.ticketmaster.co.uk/event/celtic",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.co.uk/event/celtic",
    });
    const officialAvailable = concert({
      date: "2027-05-21",
      city: "Glasgow",
      venue: "Celtic Park",
      countryCode: "GB",
      soldOut: false,
      onSale: true,
      ticketUrl: "https://www.oasisinet.com/",
      sourceName: "Oasis official site",
      sourceUrl: "https://www.oasisinet.com/",
    });
    const ticketmasterOnsale = concert({
      date: "2027-05-21",
      city: "Glasgow",
      venue: "Celtic Park",
      countryCode: "GB",
      soldOut: false,
      onSale: true,
      ticketUrl: "https://www.ticketmaster.co.uk/event/celtic",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.co.uk/event/celtic",
    });

    const carried = carrySoldOutFromPrevious([previous], [officialAvailable, ticketmasterOnsale]);
    const merged = mergeConcertsByDate("oasis", carried);
    expect(merged).toEqual([
      expect.objectContaining({
        soldOut: false,
        onSale: true,
        sourceName: "Oasis official site",
        ticketUrl: "https://www.ticketmaster.co.uk/event/celtic",
      }),
    ]);
  });

  it("keeps previous tourName and venue/city naming across Ticketmaster rescans", () => {
    const previous = concert({
      id: "metallica-2027-06-02-raleigh-nc",
      date: "2027-06-02",
      city: "Raleigh, NC",
      venue: "Carter-Finley Stadium",
      countryCode: "US",
      ticketUrl: "https://www.ticketmaster.com/event/old",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/old",
      tourName: "M72 World Tour",
    });
    const fresh = concert({
      id: "metallica-2027-06-02-raleigh-nc",
      date: "2027-06-02",
      city: "Raleigh, NC",
      venue: "Carter Finley Stadium",
      countryCode: "US",
      ticketUrl: "https://www.ticketmaster.com/event/new",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/new",
      tourName: "Metallica M72 World Tour",
      onSale: true,
    });

    const carried = carryDisplayNamesFromPrevious([previous], [fresh]);
    const merged = mergeConcertsByDate("metallica", carried);
    expect(merged).toEqual([
      expect.objectContaining({
        venue: "Carter-Finley Stadium",
        city: "Raleigh, NC",
        tourName: "M72 World Tour",
        ticketUrl: "https://www.ticketmaster.com/event/new",
      }),
    ]);
  });

  it("keeps previous venue naming when Ticketmaster shortens the venue title", () => {
    const previous = concert({
      date: "2027-06-20",
      city: "Madison, WI",
      venue: "Camp Randall Stadium",
      countryCode: "US",
      ticketUrl: "https://www.ticketmaster.com/event/old",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/old",
      tourName: "Life Burns Faster",
    });
    const fresh = concert({
      date: "2027-06-20",
      city: "Madison, WI",
      venue: "Camp Randall",
      countryCode: "US",
      ticketUrl: "https://www.ticketmaster.com/event/new",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/new",
      tourName: "Metallica: Life Burns Faster",
    });

    expect(carryDisplayNamesFromPrevious([previous], [fresh])[0]).toMatchObject({
      venue: "Camp Randall Stadium",
      tourName: "Life Burns Faster",
      ticketUrl: "https://www.ticketmaster.com/event/new",
    });
  });

  it("does not invent previous naming for brand-new shows", () => {
    const fresh = concert({
      date: "2027-09-01",
      city: "Seattle, WA",
      venue: "Lumen Field",
      countryCode: "US",
      ticketUrl: "https://www.ticketmaster.com/event/sea",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/sea",
      tourName: "Life Burns Faster",
    });
    expect(carryDisplayNamesFromPrevious([], [fresh])[0]).toEqual(fresh);
  });

  it("keeps prior sold-out when no fresh source covers the date", () => {
    const previous = concert({
      date: "2027-03-01",
      city: "Chicago, IL",
      venue: "United Center",
      countryCode: "US",
      soldOut: true,
      onSale: false,
      ticketUrl: "https://www.ticketmaster.com/event/chi",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/chi",
    });
    expect(mergeConcertsByDate("metallica", [previous])[0]?.soldOut).toBe(true);
  });

  it("prefers the local Ticketmaster domain that matches the show country", () => {
    expect(ticketUrlRank("https://www.ticketmaster.de/event/1", "DE")).toBeGreaterThan(
      ticketUrlRank("https://www.ticketmaster.com/event/1", "DE"),
    );
    expect(ticketUrlRank("https://www.ticketmaster.co.uk/event/1", "GB")).toBeGreaterThan(
      ticketUrlRank("https://www.ticketmaster.com/event/1", "GB"),
    );
    expect(ticketUrlRank("https://www.ticketmaster.com/event/1", "US")).toBeGreaterThan(
      ticketUrlRank("https://www.ticketmaster.ca/event/1", "US"),
    );

    const local = concert({
      date: "2027-07-15",
      city: "Munich",
      venue: "Olympiastadion",
      countryCode: "DE",
      ticketUrl: "https://www.ticketmaster.de/event/munich",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.de/event/munich",
    });
    const com = concert({
      date: "2027-07-15",
      city: "Munich",
      venue: "Olympiastadion",
      countryCode: "DE",
      ticketUrl: "https://www.ticketmaster.com/event/munich",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/munich",
    });
    const other = concert({
      date: "2027-07-15",
      city: "Munich",
      venue: "Olympiastadion",
      countryCode: "DE",
      ticketUrl: "https://www.oasisinet.com/",
      sourceName: "Oasis official site",
      sourceUrl: "https://www.oasisinet.com/",
      soldOut: false,
    });

    const merged = mergeConcertsByDate("oasis", [com, other, local]);
    expect(merged[0]?.ticketUrl).toBe("https://www.ticketmaster.de/event/munich");
    expect(merged[0]?.sourceName).toBe("Oasis official site");
  });

  it("drops cancelled Ticketmaster US dates after a successful scan and keeps official rows", () => {
    const officialUs = concert({
      date: "2027-08-01",
      city: "New York, NY",
      venue: "MetLife Stadium",
      countryCode: "US",
      ticketUrl: "https://www.oasisinet.com/",
      sourceName: "Oasis official site",
      sourceUrl: "https://www.oasisinet.com/",
    });
    const staleTm = concert({
      date: "2027-08-10",
      city: "Chicago, IL",
      venue: "Soldier Field",
      countryCode: "US",
      ticketUrl: "https://www.ticketmaster.com/event/chi",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/chi",
    });
    const freshTm = concert({
      date: "2027-08-20",
      city: "Los Angeles, CA",
      venue: "SoFi Stadium",
      countryCode: "US",
      ticketUrl: "https://www.ticketmaster.com/event/la",
      sourceName: "Ticketmaster",
      sourceUrl: "https://www.ticketmaster.com/event/la",
    });

    const reconciled = reconcileUsDatesAfterTicketmasterScan(
      [officialUs, staleTm],
      [freshTm],
      true,
    );
    expect(reconciled).toEqual([officialUs, freshTm]);

    const unchangedOnFailure = reconcileUsDatesAfterTicketmasterScan(
      [officialUs, staleTm],
      [],
      false,
    );
    expect(unchangedOnFailure).toEqual([officialUs, staleTm]);
  });

  it("uses a uniform 70/100 rumour threshold and requires corroboration", () => {
    expect(RUMOUR_THRESHOLD).toBe(70);
    expect(credibilityBand(85)).toBe("confirmed");
    expect(credibilityBand(70)).toBe("rumour");
    expect(credibilityBand(69)).toBe("logged");

    const now = new Date("2026-12-24T00:00:00Z");
    expect(
      corroboratedRumour(
        [signal({ title: "Pink Floyd reunion rumour", sourceName: "NME", credibility: 76 })],
        now,
      ),
    ).toBeNull();
    expect(
      corroboratedRumour(
        [
          signal({ title: "Pink Floyd reunion talks resume", sourceName: "NME", credibility: 76 }),
          signal({ title: "Pink Floyd members discuss a reunion", sourceName: "BBC", credibility: 74 }),
        ],
        now,
      )?.credibility,
    ).toBe(76);
    expect(
      corroboratedRumour(
        [
          signal({ title: "Pink Floyd reunion talks resume", sourceName: "NME", credibility: 64 }),
          signal({ title: "Pink Floyd members discuss a reunion", sourceName: "BBC", credibility: 62 }),
        ],
        now,
      ),
    ).toBeNull();

    const floyd = getArtistById("pink-floyd")!;
    expect(
      deriveStatus({
        artist: floyd,
        upcoming: [],
        signals: [signal({ title: "Pink Floyd reunion rumour", sourceName: "NME", credibility: 76 })],
        now,
      }),
    ).toBe("quiet");
    expect(
      deriveStatus({
        artist: floyd,
        upcoming: [],
        signals: [
          signal({ title: "Pink Floyd reunion talks resume", sourceName: "NME", credibility: 76 }),
          signal({ title: "Pink Floyd members discuss a reunion", sourceName: "BBC", credibility: 74 }),
        ],
        now,
      }),
    ).toBe("rumour");
  });

  it("reads the nine verified Clapton EU30 dates from the official tour listing", () => {
    const dates = parseClaptonTourEvents([
      { datetime: "2027-05-05T20:00:00", venue: { name: "Arena Zagreb", city: "Zagreb", country: "Croatia" } },
      { datetime: "2027-05-07T18:00:00", venue: { name: "Arena 8888 Sofia", city: "Sofia", country: "Bulgaria" } },
      { datetime: "2027-05-10T20:00:00", venue: { name: "MVM Dome", city: "Budapest", country: "Hungary" } },
      { datetime: "2027-05-12T18:00:00", venue: { name: "Atlas Arena", city: "Łódź", country: "Poland" } },
      { datetime: "2027-05-17T19:30:00", venue: { name: "bp pulse LIVE", city: "Birmingham", country: "United Kingdom" } },
      { datetime: "2027-05-20T19:30:00", venue: { name: "Royal Albert Hall", city: "London", country: "United Kingdom" } },
      { datetime: "2027-05-21T19:30:00", venue: { name: "Royal Albert Hall", city: "London", country: "United Kingdom" } },
      { datetime: "2027-05-23T19:30:00", venue: { name: "Royal Albert Hall", city: "London", country: "United Kingdom" } },
      { datetime: "2027-05-24T19:30:00", venue: { name: "Royal Albert Hall", city: "London", country: "United Kingdom" } },
      { datetime: "2027-06-01T20:00:00", venue: { name: "Madison Square Garden", city: "New York", country: "United States" } },
    ]);
    expect(dates).toHaveLength(9);
    expect(dates[0]).toMatchObject({ date: "2027-05-05", city: "Zagreb", venue: "Arena Zagreb", countryCode: "HR" });
    expect(dates.at(-1)).toMatchObject({ date: "2027-05-24", venue: "Royal Albert Hall", countryCode: "GB" });
  });
});

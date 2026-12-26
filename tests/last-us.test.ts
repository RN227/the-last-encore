import { describe, expect, it } from "vitest";
import {
  lastPlayedHeading,
  lastShowCardLine,
  lastShowForRegion,
  loadBoard,
  missingLastShowCopy,
} from "../src/lib/board";
import { signalLogEmpty } from "../src/lib/signal-log";

const EXPECTED_LAST_US = {
  oasis: {
    date: "2025-09-07",
    venue: "Rose Bowl",
    city: "Pasadena, CA",
    sourceUrl: "https://oasisinet.com/live/",
    card: "Last US · Sep 2025, Pasadena, CA",
  },
  "robert-plant": {
    date: "2026-10-15",
    venue: "Chicago Theatre",
    city: "Chicago, IL",
    sourceUrl:
      "https://www.setlist.fm/setlist/robert-plant-saving-grace-with-suzi-dian/2026/the-chicago-theatre-chicago-il-237560b3.html",
    card: "Last US · Oct 2026, Chicago, IL",
  },
  "eric-clapton": {
    date: "2026-09-27",
    venue: "Moody Center",
    city: "Austin, TX",
    sourceUrl: "https://www.setlist.fm/setlist/eric-clapton/2026/moody-center-austin-tx-7376aaf5.html",
    card: "Last US · Sep 2026, Austin, TX",
  },
  metallica: {
    date: "2026-11-21",
    venue: "Mohegan Sun Arena",
    city: "Uncasville, CT",
    sourceUrl: "https://www.metallica.com/tour/2026-11-21-uncasville-connecticut.html",
    card: "Last US · Nov 2026, Uncasville, CT",
  },
  "mark-knopfler": {
    date: "2019-09-25",
    venue: "Madison Square Garden",
    city: "New York, NY",
    sourceUrl: "https://en.wikipedia.org/wiki/Down_the_Road_Wherever_Tour",
    card: "Last US · Sep 2019, New York, NY",
  },
  "david-gilmour": {
    date: "2024-11-10",
    venue: "Madison Square Garden",
    city: "New York, NY",
    sourceUrl: "https://en.wikipedia.org/wiki/Luck_and_Strange_(tour)",
    card: "Last US · Nov 2024, New York, NY",
  },
  "roger-waters": {
    date: "2026-11-22",
    venue: "Suffolk Theater",
    city: "Riverhead, NY",
    sourceUrl: "https://www.setlist.fm/setlist/roger-waters/2026/suffolk-theater-riverhead-ny-637d9e7b.html",
    card: "Last US · Nov 2026, Riverhead, NY",
  },
  "guns-n-roses": {
    date: "2026-11-01",
    venue: "Hollywood Bowl",
    city: "Los Angeles, CA",
    sourceUrl: "https://gunsnroses.com/pages/tour-past-dates",
    card: "Last US · Nov 2026, Los Angeles, CA",
  },
  "dire-straits": {
    date: "1992-04-06",
    venue: "Veterans Memorial Coliseum",
    city: "Portland, OR",
    sourceUrl: "https://en.wikipedia.org/wiki/On_Every_Street_Tour",
    card: "Last US · Apr 1992, Portland, OR",
  },
  "pink-floyd": {
    date: "1994-07-18",
    venue: "Giants Stadium",
    city: "East Rutherford, NJ",
    sourceUrl: "https://en.wikipedia.org/wiki/The_Division_Bell_Tour",
    card: "Last US · Jul 1994, East Rutherford, NJ",
  },
  "led-zeppelin": {
    date: "1988-05-14",
    venue: "Madison Square Garden",
    city: "New York, NY",
    sourceUrl: "https://www.ledzeppelin.com/event/may-14-1988",
    card: "Last US · May 1988, New York, NY",
  },
} as const;

describe("verified last US shows", () => {
  const board = loadBoard();
  const byId = Object.fromEntries(board.bands.map((band) => [band.artistId, band]));

  it("stores a lastUsShow for every act", () => {
    expect(board.bands).toHaveLength(11);
    for (const [artistId, expected] of Object.entries(EXPECTED_LAST_US)) {
      expect(byId[artistId].lastUsShow).toMatchObject({
        date: expected.date,
        venue: expected.venue,
        city: expected.city,
        country: "United States",
        countryCode: "US",
        sourceUrl: expected.sourceUrl,
      });
    }
  });

  it("renders Last EU on the Europe board and Last US on the US board", () => {
    const direStraits = byId["dire-straits"];
    const plant = byId["robert-plant"];

    expect(lastShowCardLine(direStraits, "europe")).toBe("Last EU · Oct 1992, Zaragoza");
    expect(lastShowCardLine(direStraits, "us")).toBe("Last US · Apr 1992, Portland, OR");
    expect(lastShowCardLine(plant, "europe")).toBe("Last EU · Dec 2026, London");
    expect(lastShowCardLine(plant, "us")).toBe("Last US · Oct 2026, Chicago, IL");
    expect(lastShowForRegion(direStraits, "us")?.venue).toBe("Veterans Memorial Coliseum");
    expect(lastShowForRegion(direStraits, "europe")?.venue).toBe("Estadio de La Romareda");
  });

  it("keeps band-page last-show headings and empty copy region-aware", () => {
    expect(lastPlayedHeading("europe")).toBe("Last played in Europe");
    expect(lastPlayedHeading("us")).toBe("Last played in US");
    expect(missingLastShowCopy("europe")).toBe("No verified European appearance is on file.");
    expect(missingLastShowCopy("us")).toBe("No verified US appearance is on file.");
    expect(signalLogEmpty("europe")).toBe("No corroborated European tour or reunion signals yet.");
    expect(signalLogEmpty("us")).toBe("No corroborated US tour or reunion signals yet.");
  });
});

import { describe, expect, it } from "vitest";
import { parseOasisDates, parsePlantPollstarDates, upcomingOnly } from "../src/lib/dates";

describe("verified date parsers", () => {
  it("reads Oasis Live 27 European dates from the official listing", () => {
    const html = `
      TICKETS HAVE NOW SOLD OUT
      Glasgow Celtic Park May 21 . 23 . 25 . 28 . 29
      Manchester Etihad Stadium June 04 . 06 . 08 . 11 . 12 . 15 . 18 . 19 . 22 . 25 . 26
      Munich Allianz Arena July 02 . 03 . 06
      Barcelona Estadi Olímpic Lluís Companys July 10 . 11
      Amsterdam Johan Cruijff ArenA July 16 . 17
      Paris Stade de France July 20 . 23
      Rome Stadio Olimpico July 26 . 29 . 30
      Boston, MA Gillette Stadium August 10 . 13 . 14
      Las Vegas, NV Allegiant Stadium August 20 . 21 . 24
      Slane Castle September 04 . 05
      Knebworth Park September 11 . 12 . 18 . 19 . 25 . 26
    `;
    const dates = parseOasisDates(html);
    expect(dates).toHaveLength(36);
    expect(dates[0]).toMatchObject({ date: "2027-05-21", city: "Glasgow", countryCode: "GB", soldOut: true });
    expect(dates.some((item) => item.city === "Boston")).toBe(false);
  });

  it("reads Plant Pollstar triplets and drops non-Europe dates", () => {
    const text = `
      Jun 19, 2027
      Hampton Court Palace
      London, UK
      Jul 10, 2027
      Gent Jazz
      Ghent, Belgium
      Aug 28, 2027
      Palace of Republic
      Almaty, Kazakhstan
    `;
    const dates = parsePlantPollstarDates(text);
    expect(dates.map((item) => item.city)).toEqual(["London", "Ghent"]);
    expect(upcomingOnly(dates, new Date("2026-12-24T00:00:00Z"))).toHaveLength(2);
  });
});

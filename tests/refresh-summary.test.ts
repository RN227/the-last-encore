import { describe, expect, it } from "vitest";
import type { Concert } from "../src/lib/schema";
import { diffActDates, formatScanSummaryMarkdown } from "../src/lib/refresh";

function concert(partial: Partial<Concert> & Pick<Concert, "date" | "city" | "venue" | "countryCode">): Concert {
  return {
    id: `${partial.date}-${partial.city}`,
    ticketUrl: "https://www.ticketmaster.com/event/1",
    sourceName: "Ticketmaster",
    sourceUrl: "https://www.ticketmaster.com/event/1",
    onSaleAt: null,
    soldOut: false,
    ...partial,
  };
}

describe("scan summary helpers", () => {
  it("counts added, removed, and sold-out flips across EU and US pools", () => {
    const previousEu = [
      concert({ date: "2027-05-01", city: "London", venue: "Wembley", countryCode: "GB", soldOut: true }),
      concert({ date: "2027-05-10", city: "Paris", venue: "Stade de France", countryCode: "FR" }),
    ];
    const previousUs = [
      concert({ date: "2027-06-01", city: "Chicago, IL", venue: "Soldier Field", countryCode: "US" }),
    ];
    const nextEu = [
      concert({ date: "2027-05-01", city: "London", venue: "Wembley", countryCode: "GB", soldOut: false }),
      concert({ date: "2027-05-20", city: "Berlin", venue: "Olympiastadion", countryCode: "DE" }),
    ];
    const nextUs = [
      concert({ date: "2027-06-01", city: "Chicago, IL", venue: "Soldier Field", countryCode: "US" }),
      concert({ date: "2027-06-15", city: "Boston, MA", venue: "Fenway", countryCode: "US" }),
    ];

    expect(diffActDates(previousEu, previousUs, nextEu, nextUs)).toEqual({
      datesAdded: 2,
      datesRemoved: 1,
      soldOutChanged: 1,
    });
  });

  it("formats a concise markdown summary for the workflow PR body", () => {
    const markdown = formatScanSummaryMarkdown({
      scannedAt: "2027-01-01T06:00:00.000Z",
      ticketmasterUsed: true,
      acts: [
        {
          artistId: "oasis",
          name: "Oasis",
          datesAdded: 1,
          datesRemoved: 2,
          soldOutChanged: 1,
          statusChanged: false,
          previousStatus: "touring",
          status: "touring",
          signalCount: 3,
          upcomingCount: 10,
          upcomingUsCount: 4,
        },
      ],
    });

    expect(markdown).toContain("# Board scan 2027-01-01");
    expect(markdown).toContain("Ticketmaster key used: yes");
    expect(markdown).toContain("+1 / −2 dates");
    expect(markdown).toContain("1 sold-out flips");
    expect(markdown).toContain("3 signals");
  });
});

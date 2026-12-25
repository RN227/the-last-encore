import { describe, expect, it } from "vitest";
import { getArtistById } from "../src/lib/artists";
import { dedupeConcertsByDateCity, isAuxiliaryListing } from "../src/lib/authenticity";
import { fetchTicketmasterEvents, mapTicketmasterEvents } from "../src/lib/ticketmaster";
import type { Concert } from "../src/lib/schema";

function concert(partial: Partial<Concert> & Pick<Concert, "date" | "city" | "ticketUrl">): Concert {
  return {
    id: `${partial.date}-${partial.city}`,
    venue: partial.venue ?? "Sphere",
    countryCode: "US",
    sourceName: "Ticketmaster",
    sourceUrl: partial.ticketUrl ?? "https://www.ticketmaster.com/event/1",
    onSaleAt: null,
    soldOut: false,
    ...partial,
  };
}

describe("Ticketmaster attraction scanner", () => {
  it("queries Discovery for EU + UK and US by pinned attractionId and skips null acts", async () => {
    const requested: string[] = [];
    const fetchImpl: typeof fetch = async (input) => {
      requested.push(String(input));
      return new Response(JSON.stringify({ _embedded: { events: [] } }), { status: 200 });
    };

    await fetchTicketmasterEvents(getArtistById("oasis")!, "test-key", fetchImpl);
    const skipped = await fetchTicketmasterEvents(getArtistById("pink-floyd")!, "test-key", fetchImpl);

    expect(skipped).toEqual({ europe: [], us: [] });
    expect(requested).toHaveLength(2);
    expect(requested[0]).toContain("attractionId=K8vZ9171fw7");
    expect(requested[0]).toContain("apikey=test-key");
    expect(requested[0]).not.toContain("keyword=");
    expect(requested[0]).not.toContain("countryCode=US");
    expect(requested[1]).toContain("attractionId=K8vZ9171fw7");
    expect(requested[1]).toContain("countryCode=US");
  });

  it("drops auxiliary and tribute listings even on a pinned attraction, and keeps US dates", () => {
    const metallica = getArtistById("metallica")!;
    const mapped = mapTicketmasterEvents(
      [
        {
          name: "Metallica: Life Burns Faster",
          url: "https://www.ticketmaster.com/event/sphere",
          dates: { start: { localDate: "2027-01-28" }, status: { code: "offsale" } },
          _embedded: {
            attractions: [{ id: "K8vZ9171G9V", name: "Metallica" }],
            venues: [
              {
                name: "Sphere",
                city: { name: "Las Vegas" },
                state: { stateCode: "NV" },
                country: { countryCode: "US" },
                capacity: 18600,
              },
            ],
          },
        },
        {
          name: "Metallica Suite Reservation",
          url: "https://www.ticketmaster.com/event/suite",
          dates: { start: { localDate: "2027-01-28" } },
          _embedded: {
            attractions: [{ id: "K8vZ9171G9V", name: "Metallica" }],
            venues: [
              {
                name: "Sphere",
                city: { name: "Las Vegas" },
                state: { stateCode: "NV" },
                country: { countryCode: "US" },
                capacity: 18600,
              },
            ],
          },
        },
        {
          name: "Metallica 2-Day Ticket",
          url: "https://www.ticketmaster.com/event/bundle",
          dates: { start: { localDate: "2027-01-28" } },
          _embedded: {
            attractions: [{ id: "K8vZ9171G9V", name: "Metallica" }],
            venues: [
              {
                name: "Sphere",
                city: { name: "Las Vegas" },
                state: { stateCode: "NV" },
                country: { countryCode: "US" },
                capacity: 18600,
              },
            ],
          },
        },
        {
          name: "Eric Clapton Tribute Concert",
          url: "https://www.ticketmaster.com/event/tribute",
          dates: { start: { localDate: "2027-04-01" } },
          _embedded: {
            attractions: [{ id: "K8vZ9171G9V", name: "Metallica" }],
            venues: [
              {
                name: "Bal Theatre",
                city: { name: "San Leandro" },
                state: { stateCode: "CA" },
                country: { countryCode: "US" },
                capacity: 4000,
              },
            ],
          },
        },
      ],
      metallica,
      "us",
    );

    expect(isAuxiliaryListing("Metallica VIP Package")).toBe(true);
    expect(isAuxiliaryListing("Parking Pass")).toBe(true);
    expect(mapped).toHaveLength(1);
    expect(mapped[0]).toMatchObject({
      date: "2027-01-28",
      city: "Las Vegas, NV",
      venue: "Sphere",
      countryCode: "US",
      soldOut: true,
    });
  });

  it("dedupes the same date and city, preferring ticketmaster.com URLs", () => {
    const kept = dedupeConcertsByDateCity([
      concert({
        date: "2027-06-02",
        city: "Raleigh, NC",
        ticketUrl: "https://www.ticketmaster.ca/event/Z7r9jZ1AAvwAJ",
        venue: "Carter-Finley Stadium",
      }),
      concert({
        date: "2027-06-02",
        city: "Raleigh, NC",
        ticketUrl: "https://www.ticketmaster.com/event/Z7r9jZ1AAvwAJ",
        venue: "Carter-Finley Stadium",
      }),
    ]);
    expect(kept).toHaveLength(1);
    expect(kept[0]?.ticketUrl).toBe("https://www.ticketmaster.com/event/Z7r9jZ1AAvwAJ");
  });
});

import { describe, expect, it } from "vitest";
import { getArtistById } from "../src/lib/artists";
import { dedupeConcertsByDateCity, isAuxiliaryListing } from "../src/lib/authenticity";
import {
  fetchTicketmasterEvents,
  mapTicketmasterEvents,
  stripArtistTourPrefix,
  TicketmasterHttpError,
  TICKETMASTER_MAX_PAGES,
  TICKETMASTER_PAGE_SIZE,
} from "../src/lib/ticketmaster";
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
      return new Response(JSON.stringify({ _embedded: { events: [] }, page: { totalPages: 1, number: 0 } }), {
        status: 200,
      });
    };

    await fetchTicketmasterEvents(getArtistById("oasis")!, "test-key", fetchImpl, { pageDelayMs: 0 });
    const skipped = await fetchTicketmasterEvents(getArtistById("pink-floyd")!, "test-key", fetchImpl, {
      pageDelayMs: 0,
    });

    expect(skipped).toEqual({ europe: [], us: [] });
    expect(requested).toHaveLength(2);
    expect(requested[0]).toContain("attractionId=K8vZ9171fw7");
    expect(requested[0]).toContain("apikey=test-key");
    expect(requested[0]).toContain(`size=${TICKETMASTER_PAGE_SIZE}`);
    expect(requested[0]).toContain("page=0");
    expect(requested[0]).not.toContain("keyword=");
    expect(requested[0]).not.toContain("countryCode=US");
    expect(requested[1]).toContain("attractionId=K8vZ9171fw7");
    expect(requested[1]).toContain("countryCode=US");
  });

  it("pages through Discovery results for both all-regions and US queries up to the page cap", async () => {
    const requested: string[] = [];
    const fetchImpl: typeof fetch = async (input) => {
      const url = String(input);
      requested.push(url);
      const page = Number(new URL(url).searchParams.get("page") ?? "0");
      return new Response(
        JSON.stringify({
          _embedded: {
            events: [
              {
                name: `Page ${page}`,
                url: `https://www.ticketmaster.com/event/p${page}-${url.includes("countryCode=US") ? "us" : "eu"}`,
                dates: { start: { localDate: `2027-0${page + 1}-15` } },
                _embedded: {
                  attractions: [{ id: "K8vZ9171fw7", name: "Oasis" }],
                  venues: [
                    {
                      name: "Venue",
                      city: { name: url.includes("countryCode=US") ? "New York" : "London" },
                      state: url.includes("countryCode=US") ? { stateCode: "NY" } : undefined,
                      country: { countryCode: url.includes("countryCode=US") ? "US" : "GB" },
                      capacity: 50000,
                    },
                  ],
                },
              },
            ],
          },
          page: { totalPages: 7, number: page, size: TICKETMASTER_PAGE_SIZE },
        }),
        { status: 200 },
      );
    };

    const result = await fetchTicketmasterEvents(getArtistById("oasis")!, "test-key", fetchImpl, {
      pageDelayMs: 0,
    });

    expect(requested).toHaveLength(TICKETMASTER_MAX_PAGES * 2);
    expect(requested.filter((url) => !url.includes("countryCode=US"))).toHaveLength(TICKETMASTER_MAX_PAGES);
    expect(requested.filter((url) => url.includes("countryCode=US"))).toHaveLength(TICKETMASTER_MAX_PAGES);
    for (let page = 0; page < TICKETMASTER_MAX_PAGES; page += 1) {
      expect(requested.some((url) => url.includes(`page=${page}`) && !url.includes("countryCode=US"))).toBe(true);
      expect(requested.some((url) => url.includes(`page=${page}`) && url.includes("countryCode=US"))).toBe(true);
    }
    expect(result.europe.length).toBeGreaterThan(0);
    expect(result.us.length).toBeGreaterThan(0);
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
      // Discovery offsale is a sale-window signal, not inventory — never assert soldOut.
      soldOut: false,
      tourName: "Life Burns Faster",
    });
  });

  it("strips leading artist-name prefixes from Ticketmaster tour titles", () => {
    expect(stripArtistTourPrefix("Metallica: Life Burns Faster", "Metallica")).toBe("Life Burns Faster");
    expect(stripArtistTourPrefix("Metallica M72 World Tour", "Metallica")).toBe("M72 World Tour");
    expect(stripArtistTourPrefix("Oasis - Live '27", "Oasis")).toBe("Live '27");
    expect(stripArtistTourPrefix("Life Burns Faster", "Metallica")).toBe("Life Burns Faster");
    expect(stripArtistTourPrefix("Metallica", "Metallica")).toBe("Metallica");
  });

  it("does not treat Discovery onsale as clearing inventory sold-out", () => {
    const oasis = getArtistById("oasis")!;
    const mapped = mapTicketmasterEvents(
      [
        {
          name: "Oasis Live '27",
          url: "https://www.ticketmaster.com/event/foxborough",
          dates: { start: { localDate: "2027-08-13" }, status: { code: "onsale" } },
          sales: { public: { startDateTime: "2026-01-01T00:00:00Z" } },
          _embedded: {
            attractions: [{ id: "K8vZ9171fw7", name: "Oasis" }],
            venues: [
              {
                name: "Gillette Stadium",
                city: { name: "Foxborough" },
                state: { stateCode: "MA" },
                country: { countryCode: "US" },
                capacity: 65000,
              },
            ],
          },
        },
      ],
      oasis,
      "us",
    );

    expect(mapped).toEqual([
      expect.objectContaining({
        date: "2027-08-13",
        city: "Foxborough, MA",
        soldOut: false,
        onSale: true,
      }),
    ]);
  });

  it("drops cancelled Discovery listings and keeps rescheduled or postponed nights", () => {
    const oasis = getArtistById("oasis")!;
    const mapped = mapTicketmasterEvents(
      [
        {
          name: "Oasis Live '27",
          url: "https://www.ticketmaster.com/event/cancelled",
          dates: { start: { localDate: "2027-08-10" }, status: { code: "cancelled" } },
          _embedded: {
            attractions: [{ id: "K8vZ9171fw7", name: "Oasis" }],
            venues: [
              {
                name: "Soldier Field",
                city: { name: "Chicago" },
                state: { stateCode: "IL" },
                country: { countryCode: "US" },
                capacity: 60000,
              },
            ],
          },
        },
        {
          name: "Oasis Live '27",
          url: "https://www.ticketmaster.com/event/rescheduled",
          dates: { start: { localDate: "2027-08-20" }, status: { code: "rescheduled" } },
          _embedded: {
            attractions: [{ id: "K8vZ9171fw7", name: "Oasis" }],
            venues: [
              {
                name: "SoFi Stadium",
                city: { name: "Los Angeles" },
                state: { stateCode: "CA" },
                country: { countryCode: "US" },
                capacity: 70000,
              },
            ],
          },
        },
        {
          name: "Oasis Live '27",
          url: "https://www.ticketmaster.com/event/postponed",
          dates: { start: { localDate: "2027-08-24" }, status: { code: "postponed" } },
          _embedded: {
            attractions: [{ id: "K8vZ9171fw7", name: "Oasis" }],
            venues: [
              {
                name: "Allegiant Stadium",
                city: { name: "Las Vegas" },
                state: { stateCode: "NV" },
                country: { countryCode: "US" },
                capacity: 65000,
              },
            ],
          },
        },
      ],
      oasis,
      "us",
    );

    expect(mapped.map((concert) => concert.date)).toEqual(["2027-08-20", "2027-08-24"]);
    expect(mapped.every((concert) => concert.soldOut === false)).toBe(true);
  });

  it("throws TicketmasterHttpError with status when Discovery returns HTTP 401", async () => {
    const fetchImpl: typeof fetch = async () => new Response("Unauthorized", { status: 401 });

    await expect(
      fetchTicketmasterEvents(getArtistById("oasis")!, "bad-key", fetchImpl, { pageDelayMs: 0 }),
    ).rejects.toMatchObject({
      name: "TicketmasterHttpError",
      artistId: "oasis",
      status: 401,
      message: "Ticketmaster failed for oasis: 401",
    });
    await expect(
      fetchTicketmasterEvents(getArtistById("oasis")!, "bad-key", fetchImpl, { pageDelayMs: 0 }),
    ).rejects.toBeInstanceOf(TicketmasterHttpError);
  });

  it("dedupes the same date and city, preferring ticketmaster.com for US and local domains for EU", () => {
    const usKept = dedupeConcertsByDateCity([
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
    expect(usKept).toHaveLength(1);
    expect(usKept[0]?.ticketUrl).toBe("https://www.ticketmaster.com/event/Z7r9jZ1AAvwAJ");

    const deKept = dedupeConcertsByDateCity([
      concert({
        date: "2027-07-15",
        city: "Munich",
        countryCode: "DE",
        ticketUrl: "https://www.ticketmaster.com/event/munich",
        venue: "Olympiastadion",
      }),
      concert({
        date: "2027-07-15",
        city: "Munich",
        countryCode: "DE",
        ticketUrl: "https://www.ticketmaster.de/event/munich",
        venue: "Olympiastadion",
      }),
    ]);
    expect(deKept).toHaveLength(1);
    expect(deKept[0]?.ticketUrl).toBe("https://www.ticketmaster.de/event/munich");
  });
});

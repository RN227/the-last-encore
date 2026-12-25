import {
  dedupeConcertsByDateCity,
  isAuxiliaryListing,
  isTributeListing,
  needsCapacityReview,
  ticketmasterAttractionPinned,
} from "./authenticity";
import { isEurope30, normalizeBoardCountryCode } from "./europe";
import type { Artist, Concert } from "./schema";

type TicketmasterEvent = {
  id?: string;
  name?: string;
  url?: string;
  dates?: {
    start?: { localDate?: string };
    status?: { code?: string };
  };
  sales?: {
    public?: { startDateTime?: string };
  };
  _embedded?: {
    venues?: Array<{
      name?: string;
      city?: { name?: string };
      state?: { stateCode?: string };
      country?: { countryCode?: string };
      capacity?: number;
    }>;
    attractions?: Array<{ id?: string; name?: string }>;
  };
};

export type TicketmasterBoardDates = {
  europe: Concert[];
  us: Concert[];
};

function attractionMatches(event: TicketmasterEvent, artist: Artist): boolean {
  const attractions = event._embedded?.attractions ?? [];
  const attractionIds = attractions.map((attraction) => attraction.id).filter((id): id is string => Boolean(id));
  return ticketmasterAttractionPinned(attractionIds, artist);
}

function listingTitle(event: TicketmasterEvent): string {
  return `${event.name ?? ""} ${event._embedded?.attractions?.[0]?.name ?? ""}`.trim();
}

function cityLabel(venue: {
  city?: { name?: string };
  state?: { stateCode?: string };
  country?: { countryCode?: string };
}): string | null {
  const city = venue.city?.name?.trim();
  if (!city) return null;
  const state = venue.state?.stateCode?.trim();
  const country = normalizeBoardCountryCode(venue.country?.countryCode);
  if (country === "US" && state && !city.toUpperCase().endsWith(`, ${state.toUpperCase()}`)) {
    return `${city}, ${state.toUpperCase()}`;
  }
  return city;
}

export function mapTicketmasterEvents(
  events: TicketmasterEvent[],
  artist: Artist,
  region: "europe" | "us" | "all" = "europe",
): Concert[] {
  const mapped = events
    .filter((event) => attractionMatches(event, artist))
    .filter((event) => {
      const title = listingTitle(event);
      return !isAuxiliaryListing(title) && !isTributeListing(title, artist);
    })
    .filter((event) => !needsCapacityReview(event._embedded?.venues?.[0]?.capacity))
    .map((event) => {
      const venue = event._embedded?.venues?.[0];
      const countryCode = normalizeBoardCountryCode(venue?.country?.countryCode);
      const date = event.dates?.start?.localDate;
      const city = venue ? cityLabel(venue) : null;
      if (!countryCode || !date || !venue?.name || !city || !event.url) return null;
      if (region === "europe" && !isEurope30(countryCode)) return null;
      if (region === "us" && countryCode !== "US") return null;
      if (region === "all" && !isEurope30(countryCode) && countryCode !== "US") return null;
      const onSaleAt = event.sales?.public?.startDateTime ?? null;
      const soldOut = event.dates?.status?.code === "offsale";
      const concert: Concert = {
        id: `${artist.slug}-${date}-${city.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        date,
        venue: venue.name,
        city,
        countryCode,
        ticketUrl: event.url,
        sourceName: "Ticketmaster",
        sourceUrl: event.url,
        onSaleAt,
        soldOut,
        onSale: !soldOut && (event.dates?.status?.code === "onsale" || Boolean(onSaleAt)),
        tourName: event.name,
      };
      return concert;
    })
    .filter((event): event is Concert => event !== null);

  return dedupeConcertsByDateCity(mapped);
}

async function fetchDiscoveryEvents(
  artist: Artist,
  apiKey: string,
  fetchImpl: typeof fetch,
  extra: Record<string, string> = {},
): Promise<TicketmasterEvent[]> {
  const params = new URLSearchParams({
    apikey: apiKey,
    attractionId: artist.ticketmasterAttractionId ?? "",
    classificationName: "music",
    size: "50",
    sort: "date,asc",
    ...extra,
  });
  const response = await fetchImpl(`https://app.ticketmaster.com/discovery/v2/events.json?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Ticketmaster failed for ${artist.id}: ${response.status}`);
  }
  const payload = (await response.json()) as { _embedded?: { events?: TicketmasterEvent[] } };
  return payload._embedded?.events ?? [];
}

export async function fetchTicketmasterEvents(
  artist: Artist,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<TicketmasterBoardDates> {
  if (!artist.ticketmasterAttractionId) return { europe: [], us: [] };
  const [europeEvents, usEvents] = await Promise.all([
    fetchDiscoveryEvents(artist, apiKey, fetchImpl),
    fetchDiscoveryEvents(artist, apiKey, fetchImpl, { countryCode: "US" }),
  ]);
  return {
    europe: mapTicketmasterEvents(europeEvents, artist, "europe"),
    us: mapTicketmasterEvents(usEvents, artist, "us"),
  };
}

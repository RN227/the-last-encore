import { isTributeListing, needsCapacityReview, ticketmasterAttractionPinned } from "./authenticity";
import { filterEurope30Events, normalizeCountryCode } from "./europe";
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
      country?: { countryCode?: string };
      capacity?: number;
    }>;
    attractions?: Array<{ id?: string; name?: string }>;
  };
};

function attractionMatches(event: TicketmasterEvent, artist: Artist): boolean {
  const attractions = event._embedded?.attractions ?? [];
  const attractionIds = attractions.map((attraction) => attraction.id).filter((id): id is string => Boolean(id));
  if (artist.ticketmasterAttractionIds.length > 0) {
    return ticketmasterAttractionPinned(attractionIds, artist);
  }
  return false;
}

export function mapTicketmasterEvents(events: TicketmasterEvent[], artist: Artist): Concert[] {
  const mapped = events
    .filter((event) => attractionMatches(event, artist))
    .filter((event) => !isTributeListing(`${event.name ?? ""} ${event._embedded?.attractions?.[0]?.name ?? ""}`, artist))
    .filter((event) => !needsCapacityReview(event._embedded?.venues?.[0]?.capacity))
    .map((event) => {
      const venue = event._embedded?.venues?.[0];
      const countryCode = normalizeCountryCode(venue?.country?.countryCode);
      const date = event.dates?.start?.localDate;
      if (!countryCode || !date || !venue?.name || !venue.city?.name || !event.url) return null;
      const onSaleAt = event.sales?.public?.startDateTime ?? null;
      const concert: Concert = {
        id: `${artist.slug}-${date}-${venue.city.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        date,
        venue: venue.name,
        city: venue.city.name,
        countryCode,
        ticketUrl: event.url,
        sourceName: "Ticketmaster",
        sourceUrl: event.url,
        onSaleAt,
        soldOut: event.dates?.status?.code === "offsale",
      };
      return concert;
    })
    .filter((event): event is Concert => event !== null);

  return filterEurope30Events(mapped);
}

export async function fetchTicketmasterEvents(
  artist: Artist,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Concert[]> {
  const params = new URLSearchParams({
    apikey: apiKey,
    keyword: artist.ticketmasterKeyword,
    classificationName: "music",
    size: "50",
    sort: "date,asc",
  });
  const response = await fetchImpl(`https://app.ticketmaster.com/discovery/v2/events.json?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Ticketmaster failed for ${artist.id}: ${response.status}`);
  }
  const payload = (await response.json()) as { _embedded?: { events?: TicketmasterEvent[] } };
  return mapTicketmasterEvents(payload._embedded?.events ?? [], artist);
}

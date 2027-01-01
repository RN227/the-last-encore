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

type TicketmasterDiscoveryPage = {
  _embedded?: { events?: TicketmasterEvent[] };
  page?: {
    size?: number;
    totalElements?: number;
    totalPages?: number;
    number?: number;
  };
};

export type TicketmasterBoardDates = {
  europe: Concert[];
  us: Concert[];
};

export class TicketmasterHttpError extends Error {
  readonly artistId: string;
  readonly status: number;

  constructor(artistId: string, status: number) {
    super(`Ticketmaster failed for ${artistId}: ${status}`);
    this.name = "TicketmasterHttpError";
    this.artistId = artistId;
    this.status = status;
  }
}

/** Discovery page size (API max). Cap deep paging to avoid rate-limit / deep-page failures. */
export const TICKETMASTER_PAGE_SIZE = 200;
export const TICKETMASTER_MAX_PAGES = 5;
export const TICKETMASTER_PAGE_DELAY_MS = 250;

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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function ticketmasterStatusCode(event: TicketmasterEvent): string | null {
  const code = event.dates?.status?.code?.trim().toLowerCase();
  return code || null;
}

/** Discovery cancelled listings are dropped; rescheduled/postponed stay on the board. */
export function isCancelledTicketmasterStatus(code: string | null | undefined): boolean {
  return code?.toLowerCase() === "cancelled";
}

/**
 * Strip a leading artist-name prefix from Discovery event titles used as tour names.
 * Handles "Metallica: X", "Metallica - X", and "Metallica X".
 */
export function stripArtistTourPrefix(eventName: string | undefined | null, artistName: string): string | undefined {
  const raw = eventName?.trim();
  if (!raw) return undefined;
  const artist = artistName.trim();
  if (!artist) return raw;

  const escaped = artist.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const stripped = raw.replace(new RegExp(`^${escaped}(?:\\s*[:\\-–—]\\s*|\\s+)`, "i"), "").trim();
  return stripped || raw;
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
    .filter((event) => !isCancelledTicketmasterStatus(ticketmasterStatusCode(event)))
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
      const statusCode = ticketmasterStatusCode(event);
      // Discovery onsale/offsale describe the sale window, not inventory. Never assert soldOut here.
      const soldOut = false;
      const tourName = stripArtistTourPrefix(event.name, artist.name);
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
        onSale: statusCode === "onsale" || Boolean(onSaleAt),
        ...(tourName ? { tourName } : {}),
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
  delayMs = TICKETMASTER_PAGE_DELAY_MS,
): Promise<TicketmasterEvent[]> {
  const collected: TicketmasterEvent[] = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages && page < TICKETMASTER_MAX_PAGES) {
    if (page > 0 && delayMs > 0) {
      await sleep(delayMs);
    }
    const params = new URLSearchParams({
      apikey: apiKey,
      attractionId: artist.ticketmasterAttractionId ?? "",
      classificationName: "music",
      size: String(TICKETMASTER_PAGE_SIZE),
      page: String(page),
      sort: "date,asc",
      ...extra,
    });
    const response = await fetchImpl(`https://app.ticketmaster.com/discovery/v2/events.json?${params.toString()}`);
    if (!response.ok) {
      throw new TicketmasterHttpError(artist.id, response.status);
    }
    const payload = (await response.json()) as TicketmasterDiscoveryPage;
    collected.push(...(payload._embedded?.events ?? []));
    totalPages = Math.max(1, payload.page?.totalPages ?? 1);
    page += 1;
  }

  return collected;
}

export async function fetchTicketmasterEvents(
  artist: Artist,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
  options?: { pageDelayMs?: number },
): Promise<TicketmasterBoardDates> {
  if (!artist.ticketmasterAttractionId) return { europe: [], us: [] };
  const delayMs = options?.pageDelayMs ?? TICKETMASTER_PAGE_DELAY_MS;
  // Sequential region queries + per-page delay to respect Discovery rate limits.
  const europeEvents = await fetchDiscoveryEvents(artist, apiKey, fetchImpl, {}, delayMs);
  if (delayMs > 0) await sleep(delayMs);
  const usEvents = await fetchDiscoveryEvents(artist, apiKey, fetchImpl, { countryCode: "US" }, delayMs);
  return {
    europe: mapTicketmasterEvents(europeEvents, artist, "europe"),
    us: mapTicketmasterEvents(usEvents, artist, "us"),
  };
}

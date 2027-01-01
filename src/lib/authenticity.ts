import { classifySource } from "./credibility";
import type { Artist, Concert, Signal } from "./schema";

export const RUMOUR_THRESHOLD = 70;
export const CONFIRMED_THRESHOLD = 85;
export const SMALL_VENUE_CAP = 1000;

const TRIBUTE_KEYWORDS =
  /\b(tribute|candlelight|orchestra plays|symphonic|experience|music of|celebration of|cover band|karaoke)\b/i;

const AUXILIARY_LISTING =
  /\b(suite reservations?|2-day tickets?|2 day tickets?|parking|vip|packages?)\b/i;

const CITY_ALIASES: Record<string, string> = {
  munchen: "munich",
  muenchen: "munich",
  koln: "cologne",
  koeln: "cologne",
  lodz: "lodz",
  wien: "vienna",
  praha: "prague",
  "praha 9": "prague",
  roma: "rome",
  milano: "milan",
  lisboa: "lisbon",
  bruxelles: "brussels",
  brussel: "brussels",
  antwerpen: "antwerp",
  geneve: "geneva",
  zuerich: "zurich",
  kobenhavn: "copenhagen",
  goteborg: "gothenburg",
};

export function normalizeCity(city: string): string {
  const folded = city
    .replace(/[łŁ]/g, "l")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return CITY_ALIASES[folded] ?? folded;
}

export function venueToken(venue: string): string {
  return venue
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((part) => part && !["the", "and", "of"].includes(part))
    .slice(0, 3)
    .join("-");
}

export function canonicalConcertKey(artistId: string, concert: Pick<Concert, "date" | "city" | "venue">): string {
  return `${artistId}|${concert.date}|${normalizeCity(concert.city)}|${venueToken(concert.venue)}`;
}

export function isAllowlistedSideProject(title: string, artist: Artist): boolean {
  const haystack = title.toLowerCase();
  return artist.sideProjectAllowlist.some((project) => haystack.includes(project.toLowerCase()));
}

export function isTributeListing(title: string, artist: Artist): boolean {
  if (TRIBUTE_KEYWORDS.test(title)) return true;
  if (isAllowlistedSideProject(title, artist)) return false;
  const haystack = title.toLowerCase();
  return artist.tributeBlocklist.some((entry) => haystack.includes(entry.toLowerCase()));
}

export function isAuxiliaryListing(title: string): boolean {
  return AUXILIARY_LISTING.test(title);
}

/** Prefer the Ticketmaster locale that matches the show's country, then .com, then any other TM host. */
export const LOCAL_TICKETMASTER_HOSTS: Record<string, string> = {
  DE: "ticketmaster.de",
  GB: "ticketmaster.co.uk",
  NL: "ticketmaster.nl",
  IE: "ticketmaster.ie",
  FR: "ticketmaster.fr",
  ES: "ticketmaster.es",
  IT: "ticketmaster.it",
  AT: "ticketmaster.at",
  CH: "ticketmaster.ch",
  BE: "ticketmaster.be",
  DK: "ticketmaster.dk",
  SE: "ticketmaster.se",
  NO: "ticketmaster.no",
  FI: "ticketmaster.fi",
  PL: "ticketmaster.pl",
  CZ: "ticketmaster.cz",
};

export function ticketUrlRank(url: string | null | undefined, countryCode?: string | null): number {
  if (!url) return 0;
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    const local = countryCode ? LOCAL_TICKETMASTER_HOSTS[countryCode] : undefined;
    if (local && host === local) return 4;
    if (host === "ticketmaster.com") return 3;
    if (host.includes("ticketmaster.")) return 2;
    return 1;
  } catch {
    return 0;
  }
}

export function dedupeConcertsByDateCity(concerts: Concert[]): Concert[] {
  const chosen = new Map<string, Concert>();
  for (const concert of concerts) {
    const key = `${concert.date}|${normalizeCity(concert.city)}`;
    const current = chosen.get(key);
    if (!current) {
      chosen.set(key, concert);
      continue;
    }
    const countryCode = concert.countryCode || current.countryCode;
    if (
      ticketUrlRank(concert.ticketUrl ?? concert.sourceUrl, countryCode) >
      ticketUrlRank(current.ticketUrl ?? current.sourceUrl, countryCode)
    ) {
      chosen.set(key, concert);
    }
  }
  return [...chosen.values()].sort((a, b) => a.date.localeCompare(b.date) || a.city.localeCompare(b.city));
}

export function officialDomains(artist: Artist): string[] {
  return [artist.officialUrls.site, artist.officialUrls.tourPage, artist.officialSite]
    .map((url) => {
      try {
        return new URL(url).hostname.replace(/^www\./, "");
      } catch {
        return "";
      }
    })
    .filter(Boolean);
}

export function isAllowlistedOfficialUrl(url: string, artist: Artist): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return officialDomains(artist).some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

export function ticketmasterAttractionPinned(
  attractionIds: string[],
  artist: Artist,
): boolean {
  if (!artist.ticketmasterAttractionId) return false;
  return attractionIds.includes(artist.ticketmasterAttractionId);
}

export function needsCapacityReview(capacity: number | null | undefined): boolean {
  return typeof capacity === "number" && capacity > 0 && capacity < SMALL_VENUE_CAP;
}

export function dedupeConcertsByCanonicalKey(artistId: string, concerts: Concert[]): Concert[] {
  const seen = new Set<string>();
  const result: Concert[] = [];
  for (const concert of concerts) {
    const key = canonicalConcertKey(artistId, concert);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(concert);
  }
  return result;
}

export function isTicketmasterConcert(concert: Pick<Concert, "sourceName">): boolean {
  return concert.sourceName.toLowerCase().includes("ticketmaster");
}

/**
 * When a keyed Ticketmaster US fetch succeeds, fresh TM results replace prior TM-sourced
 * future US dates. Official/partner dates are kept. On fetch failure / no key, leave previous alone.
 */
export function reconcileUsDatesAfterTicketmasterScan(
  previousUs: Concert[],
  freshUs: Concert[],
  scannedSuccessfully: boolean,
): Concert[] {
  if (!scannedSuccessfully) return previousUs;
  const kept = previousUs.filter((concert) => !isTicketmasterConcert(concert));
  return [...kept, ...freshUs];
}

function pickBestTicketUrl(concerts: Concert[], countryCode?: string | null): string | null {
  let best: string | null = null;
  let bestRank = -1;
  for (const concert of concerts) {
    const url = concert.ticketUrl ?? concert.sourceUrl;
    const rank = ticketUrlRank(url, countryCode ?? concert.countryCode);
    // Later equal-rank URLs win so a fresh Ticketmaster link can replace an older one.
    if (rank >= bestRank) {
      best = concert.ticketUrl ?? concert.sourceUrl;
      bestRank = rank;
    }
  }
  return best;
}

/**
 * Official/partner pages can set or clear soldOut.
 * Ticketmaster Discovery cannot: onsale/offsale leave soldOut unchanged, so TM rows never
 * contribute a clearing or setting signal. Without an official row, any soldOut:true in the
 * group (typically carried from previous board data) is preserved.
 */
export function resolveSoldOut(group: Concert[]): boolean {
  const official = group.filter((concert) => !isTicketmasterConcert(concert));
  if (official.length > 0) {
    return official.some((concert) => concert.soldOut);
  }
  return group.some((concert) => concert.soldOut);
}

/**
 * When a fresh Ticketmaster scan replaces prior TM rows, preserve soldOut from the previous
 * board onto matching dates. An official/partner row that explicitly marks the night available
 * (soldOut: false) clears the flag; TM alone never does.
 */
export function carrySoldOutFromPrevious(previous: Concert[], next: Concert[]): Concert[] {
  const previousSoldOutKeys = new Set(
    previous
      .filter((concert) => concert.soldOut)
      .map((concert) => `${concert.date}|${normalizeCity(concert.city)}`),
  );
  if (previousSoldOutKeys.size === 0) return next;

  return next.map((concert) => {
    const key = `${concert.date}|${normalizeCity(concert.city)}`;
    if (!previousSoldOutKeys.has(key)) return concert;
    // Official/partner explicitly available clears sold-out for that night.
    if (!isTicketmasterConcert(concert) && !concert.soldOut) return concert;
    if (concert.soldOut) {
      return concert.onSale ? { ...concert, onSale: false } : concert;
    }
    return { ...concert, soldOut: true, onSale: false };
  });
}

function displayMatchKey(concert: Pick<Concert, "date" | "city">): string {
  return `${concert.date}|${normalizeCity(concert.city)}`;
}

function pickPreviousDisplay(previous: Concert[], concert: Concert): Concert | undefined {
  const byId = previous.find((row) => row.id === concert.id);
  if (byId) return byId;
  const key = displayMatchKey(concert);
  const matches = previous.filter((row) => displayMatchKey(row) === key);
  if (matches.length === 0) return undefined;
  return matches.find((row) => !isTicketmasterConcert(row)) ?? matches[0];
}

/**
 * Keep tourName / venue / city stable across rescans for the same show (matched by id or
 * date+city). Previous non-empty values win; new shows keep their incoming naming.
 */
export function carryDisplayNamesFromPrevious(previous: Concert[], next: Concert[]): Concert[] {
  if (previous.length === 0) return next;

  return next.map((concert) => {
    const prior = pickPreviousDisplay(previous, concert);
    if (!prior) return concert;

    const venue = prior.venue.trim() ? prior.venue : concert.venue;
    const city = prior.city.trim() ? prior.city : concert.city;
    const priorTour = prior.tourName?.trim();
    const tourName = priorTour || concert.tourName;

    if (venue === concert.venue && city === concert.city && tourName === concert.tourName) {
      return concert;
    }

    return {
      ...concert,
      venue,
      city,
      ...(tourName ? { tourName } : {}),
    };
  });
}

function pickOnSaleAt(concerts: Concert[]): string | null {
  const values = concerts
    .map((concert) => concert.onSaleAt)
    .filter((value): value is string => Boolean(value))
    .sort();
  return values[0] ?? null;
}

function concertIdFor(artistId: string, concert: Pick<Concert, "date" | "city">): string {
  return `${artistId}-${concert.date}-${concert.city.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

/**
 * One show per calendar night. Prefer curated/official venue + city naming,
 * keep the strongest country-matched Ticketmaster ticket link, and resolve sold-out
 * from official/partner pages (or preserved previous sold-out). TM never clears soldOut.
 */
export function mergeConcertsByDate(artistId: string, concerts: Concert[]): Concert[] {
  const byDate = new Map<string, Concert[]>();
  for (const concert of concerts) {
    const group = byDate.get(concert.date) ?? [];
    group.push(concert);
    byDate.set(concert.date, group);
  }

  return [...byDate.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, group]) => {
      const curated = group.find((concert) => !isTicketmasterConcert(concert)) ?? group[0];
      const soldOut = resolveSoldOut(group);
      const onSaleAt = pickOnSaleAt(group);
      const ticketUrl = pickBestTicketUrl(group, curated.countryCode) ?? curated.ticketUrl;
      const tourName =
        group.find((concert) => !isTicketmasterConcert(concert) && concert.tourName)?.tourName ??
        group.find((concert) => concert.tourName)?.tourName;
      return {
        id: concertIdFor(artistId, curated),
        date: curated.date,
        venue: curated.venue,
        city: curated.city,
        countryCode: curated.countryCode,
        ticketUrl,
        sourceName: curated.sourceName,
        sourceUrl: curated.sourceUrl,
        onSaleAt,
        soldOut,
        onSale: soldOut ? false : group.some((concert) => Boolean(concert.onSale)) || Boolean(onSaleAt),
        ...(tourName ? { tourName } : {}),
      } satisfies Concert;
    });
}

export function corroboratedRumour(signals: Signal[], now = new Date()): Signal | null {
  const recent = signals.filter((signal) => {
    if (!signal.publishedAt) return false;
    return now.getTime() - Date.parse(signal.publishedAt) <= 60 * 86_400_000;
  });
  const denial = /\b(nil|ruled out|rules out|no reunion|not interested|always (his|my) plan|one-off|one off)\b/i;
  const heating = recent.filter((signal) => {
    if (signal.credibility < RUMOUR_THRESHOLD) return false;
    if (denial.test(signal.title)) return false;
    const kind = signal.breakdown.sourceKind || classifySource(signal);
    return kind === "major_music_press" || kind === "official_artist_site" || kind === "regional_promoter";
  });
  const independent = new Set(heating.map((signal) => signal.sourceName.toLowerCase()));
  if (independent.size < 2) return null;
  return heating.sort((a, b) => b.credibility - a.credibility)[0] ?? null;
}

export function credibilityBand(score: number): "confirmed" | "rumour" | "logged" {
  if (score >= CONFIRMED_THRESHOLD) return "confirmed";
  if (score >= RUMOUR_THRESHOLD) return "rumour";
  return "logged";
}

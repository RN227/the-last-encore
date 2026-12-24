import { classifySource } from "./credibility";
import type { Artist, Concert, Signal } from "./schema";

export const RUMOUR_THRESHOLD = 70;
export const CONFIRMED_THRESHOLD = 85;
export const SMALL_VENUE_CAP = 1000;

const TRIBUTE_KEYWORDS =
  /\b(tribute|candlelight|orchestra plays|symphonic|experience|music of|celebration of|cover band|karaoke)\b/i;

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
  if (artist.ticketmasterAttractionIds.length === 0) return false;
  return attractionIds.some((id) => artist.ticketmasterAttractionIds.includes(id));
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

import { EUROPE_COUNTRY_NAME, isEurope30, normalizeCountryCode } from "./europe";
import type { Artist, LastPlayed } from "./schema";

type Setlist = {
  eventDate?: string;
  venue?: {
    name?: string;
    city?: {
      name?: string;
      country?: { code?: string };
    };
  };
  url?: string;
};

function toIsoDate(value: string | undefined): string | null {
  if (!value) return null;
  const match = value.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export async function fetchLastEuropeanSetlist(
  artist: Artist,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<LastPlayed | null> {
  const params = new URLSearchParams({ artistName: artist.name, p: "1" });
  const response = await fetchImpl(`https://api.setlist.fm/rest/1.0/search/setlists?${params.toString()}`, {
    headers: {
      Accept: "application/json",
      "x-api-key": apiKey,
    },
  });
  if (!response.ok) {
    throw new Error(`Setlist.fm failed for ${artist.id}: ${response.status}`);
  }
  const payload = (await response.json()) as { setlist?: Setlist[] };
  const today = new Date().toISOString().slice(0, 10);
  const past = (payload.setlist ?? [])
    .map((setlist) => {
      const date = toIsoDate(setlist.eventDate);
      const countryCode = normalizeCountryCode(setlist.venue?.city?.country?.code);
      const venue = setlist.venue?.name;
      const city = setlist.venue?.city?.name;
      if (!date || date >= today || !countryCode || !isEurope30(countryCode) || !venue || !city || !setlist.url) {
        return null;
      }
      return {
        date,
        venue,
        city,
        country: EUROPE_COUNTRY_NAME[countryCode],
        countryCode,
        sourceName: "Setlist.fm",
        sourceUrl: setlist.url,
        note: `Most recent Setlist.fm European listing for ${artist.name}.`,
      } satisfies LastPlayed;
    })
    .filter((item): item is LastPlayed => Boolean(item))
    .sort((a, b) => b.date.localeCompare(a.date));
  return past[0] ?? null;
}

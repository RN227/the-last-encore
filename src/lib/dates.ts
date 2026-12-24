import { dedupeConcertsByCanonicalKey } from "./authenticity";
import { normalizeCountryCode } from "./europe";
import type { Concert } from "./schema";

const MONTHS: Record<string, string> = {
  january: "01",
  jan: "01",
  february: "02",
  feb: "02",
  march: "03",
  mar: "03",
  april: "04",
  apr: "04",
  may: "05",
  june: "06",
  jun: "06",
  july: "07",
  jul: "07",
  august: "08",
  aug: "08",
  september: "09",
  sep: "09",
  sept: "09",
  october: "10",
  oct: "10",
  november: "11",
  nov: "11",
  december: "12",
  dec: "12",
};

function concertId(slug: string, date: string, city: string): string {
  return `${slug}-${date}-${city.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function makeConcert(
  slug: string,
  date: string,
  venue: string,
  city: string,
  country: string,
  sourceName: string,
  sourceUrl: string,
  ticketUrl: string | null,
  soldOut: boolean,
): Concert | null {
  const countryCode = normalizeCountryCode(country);
  if (!countryCode) return null;
  return {
    id: concertId(slug, date, city),
    date,
    venue,
    city,
    countryCode,
    ticketUrl,
    sourceName,
    sourceUrl,
    onSaleAt: null,
    soldOut,
  };
}

export function parseOasisDates(html: string): Concert[] {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const soldOut = /tickets have now sold out/i.test(text);
  const sourceUrl = "https://www.oasisinet.com/";
  const sourceName = "Oasis official site";
  const ticketUrl = "https://www.oasisinet.com/";
  const year = "2027";
  const blocks: Array<{ city: string; venue: string; country: string; pattern: RegExp }> = [
    { city: "Glasgow", venue: "Celtic Park", country: "GB", pattern: /Glasgow Celtic Park May ([0-9 .]+)/i },
    {
      city: "Manchester",
      venue: "Etihad Stadium",
      country: "GB",
      pattern: /Manchester Etihad Stadium June ([0-9 .]+)/i,
    },
    { city: "Munich", venue: "Allianz Arena", country: "DE", pattern: /Munich Allianz Arena July ([0-9 .]+)/i },
    {
      city: "Barcelona",
      venue: "Estadi Olímpic Lluís Companys",
      country: "ES",
      pattern: /Barcelona Estadi Ol[ií]mpic Llu[ií]s Companys July ([0-9 .]+)/i,
    },
    {
      city: "Amsterdam",
      venue: "Johan Cruijff ArenA",
      country: "NL",
      pattern: /Amsterdam Johan Cruijff ArenA July ([0-9 .]+)/i,
    },
    { city: "Paris", venue: "Stade de France", country: "FR", pattern: /Paris Stade de France July ([0-9 .]+)/i },
    { city: "Rome", venue: "Stadio Olimpico", country: "IT", pattern: /Rome Stadio Olimpico July ([0-9 .]+)/i },
    { city: "Slane", venue: "Slane Castle", country: "IE", pattern: /Slane Castle September ([0-9 .]+)/i },
    {
      city: "Knebworth",
      venue: "Knebworth Park",
      country: "GB",
      pattern: /Knebworth Park September ([0-9 .]+)/i,
    },
  ];

  const monthFor: Record<string, string> = {
    Glasgow: "05",
    Manchester: "06",
    Munich: "07",
    Barcelona: "07",
    Amsterdam: "07",
    Paris: "07",
    Rome: "07",
    Slane: "09",
    Knebworth: "09",
  };

  const concerts: Concert[] = [];
  for (const block of blocks) {
    const match = text.match(block.pattern);
    if (!match) continue;
    const days = match[1]
      .split(".")
      .map((part) => part.trim())
      .filter(Boolean);
    for (const day of days) {
      const date = `${year}-${monthFor[block.city]}-${day.padStart(2, "0")}`;
      const concert = makeConcert(
        "oasis",
        date,
        block.venue,
        block.city,
        block.country,
        sourceName,
        sourceUrl,
        ticketUrl,
        soldOut,
      );
      if (concert) concerts.push(concert);
    }
  }
  return concerts;
}

export function parseMetallicaTourDates(html: string): Concert[] {
  const text = html.replace(/<[^>]+>/g, "\n");
  const matches = [
    ...text.matchAll(
      /(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(20\d{2})\s+([^\n]+)\s+(United States|Canada|Mexico|[A-Za-z ]+)/gi,
    ),
  ];
  const concerts: Concert[] = [];
  for (const match of matches) {
    const month = MONTHS[match[1].toLowerCase()];
    const day = match[2].padStart(2, "0");
    const year = match[3];
    const place = match[4].replace(/\s+/g, " ").trim();
    const country = match[5].trim();
    const countryCode = normalizeCountryCode(country);
    if (!month || !countryCode) continue;
    const [cityPart, region] = place.split(",").map((part) => part.trim());
    const city = cityPart || place;
    concerts.push({
      id: concertId("metallica", `${year}-${month}-${day}`, city),
      date: `${year}-${month}-${day}`,
      venue: region || "Venue TBA",
      city,
      countryCode,
      ticketUrl: "https://www.metallica.com/tour/",
      sourceName: "Metallica official tour page",
      sourceUrl: "https://www.metallica.com/tour/",
      onSaleAt: null,
      soldOut: false,
    });
  }
  return concerts;
}

const PLANT_DATE = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),\s+(20\d{2})$/i;
const PLANT_PLACE = /^(.+),\s+(.+)$/;

export function parsePlantPollstarDates(text: string): Concert[] {
  const lines = text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "\n")
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const concerts: Concert[] = [];
  for (let i = 0; i < lines.length - 2; i += 1) {
    const dateMatch = lines[i].match(PLANT_DATE);
    if (!dateMatch) continue;
    const venue = lines[i + 1];
    const place = lines[i + 2].match(PLANT_PLACE);
    if (!place) continue;
    const month = MONTHS[dateMatch[1].toLowerCase()];
    const day = dateMatch[2].padStart(2, "0");
    const year = dateMatch[3];
    const city = place[1].trim();
    const country = place[2].trim();
    const countryCode = normalizeCountryCode(country === "UK" ? "GB" : country);
    if (!month || !countryCode) continue;
    concerts.push({
      id: concertId("robert-plant", `${year}-${month}-${day}`, city),
      date: `${year}-${month}-${day}`,
      venue,
      city,
      countryCode,
      ticketUrl: "https://www.robertplant.com/",
      sourceName: "Pollstar News",
      sourceUrl: "https://news.pollstar.com/2026/11/16/robert-plant-expands-2027-tour-with-saving-grace/",
      onSaleAt: null,
      soldOut: false,
    });
  }
  return concerts;
}

const CLAPTON_COUNTRY: Record<string, string> = {
  croatia: "HR",
  bulgaria: "BG",
  hungary: "HU",
  poland: "PL",
  "united kingdom": "GB",
  uk: "GB",
};

export type BandsintownEvent = {
  datetime?: string;
  venue?: {
    name?: string;
    city?: string;
    country?: string;
  };
  offers?: Array<{ url?: string }>;
  url?: string;
};

export function parseClaptonTourEvents(events: BandsintownEvent[]): Concert[] {
  const concerts: Concert[] = [];
  for (const event of events) {
    const date = event.datetime?.slice(0, 10);
    const venue = event.venue?.name?.trim();
    const city = event.venue?.city?.trim();
    const country = event.venue?.country?.trim().toLowerCase() ?? "";
    const countryCode = normalizeCountryCode(CLAPTON_COUNTRY[country] ?? event.venue?.country);
    if (!date || !venue || !city || !countryCode) continue;
    concerts.push({
      id: concertId("eric-clapton", date, city),
      date,
      venue,
      city,
      countryCode,
      ticketUrl: "https://ericclapton.com/pages/tour",
      sourceName: "Eric Clapton official tour page",
      sourceUrl: "https://ericclapton.com/pages/tour",
      onSaleAt: null,
      soldOut: false,
    });
  }
  return concerts;
}

export function upcomingOnly(concerts: Concert[], today = new Date()): Concert[] {
  const stamp = today.toISOString().slice(0, 10);
  return concerts
    .filter((concert) => concert.date >= stamp)
    .sort((a, b) => a.date.localeCompare(b.date) || a.city.localeCompare(b.city));
}

export function dedupeConcerts(concerts: Concert[], artistId = "unknown"): Concert[] {
  return dedupeConcertsByCanonicalKey(artistId, concerts);
}

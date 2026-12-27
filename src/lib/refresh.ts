import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import historyFile from "../../config/history.json";
import { ARTISTS, assertArtistRegistryIntegrity } from "./artists";
import { isTributeListing, mergeConcertsByDate } from "./authenticity";
import {
  applyCorroboration,
  classifySource,
  isIrrelevantNoise,
  scoreTitle,
} from "./credibility";
import {
  parseClaptonTourEvents,
  parseMetallicaTourDates,
  parseOasisDates,
  parsePlantPollstarDates,
  upcomingOnly,
  type BandsintownEvent,
} from "./dates";
import { fetchArtistNews } from "./news";
import {
  bandsFileSchema,
  lastPlayedSchema,
  lastUsShowSchema,
  type BandRecord,
  type Concert,
  type LastPlayed,
  type LastUsShow,
  type Signal,
} from "./schema";
import { fetchLastEuropeanSetlist } from "./setlistfm";
import { buildVerdict, deriveStatus } from "./status";
import { fetchTicketmasterEvents } from "./ticketmaster";

type HistoryFile = {
  lastPlayed: Array<LastPlayed & { artistId: string }>;
  lastUsShow: Array<LastUsShow & { artistId: string }>;
};

const HISTORY = historyFile as HistoryFile;

function lastPlayedFor(artistId: string): LastPlayed | null {
  const row = HISTORY.lastPlayed.find((item) => item.artistId === artistId);
  if (!row) return null;
  return lastPlayedSchema.parse({
    date: row.date,
    venue: row.venue,
    city: row.city,
    country: row.country,
    countryCode: row.countryCode,
    sourceName: row.sourceName,
    sourceUrl: row.sourceUrl,
    note: row.note,
  });
}

function lastUsShowFor(artistId: string): LastUsShow {
  const row = HISTORY.lastUsShow.find((item) => item.artistId === artistId);
  if (!row) {
    throw new Error(`Missing verified last US show for ${artistId}`);
  }
  return lastUsShowSchema.parse({
    date: row.date,
    venue: row.venue,
    city: row.city,
    country: row.country,
    countryCode: row.countryCode,
    sourceName: row.sourceName,
    sourceUrl: row.sourceUrl,
    note: row.note,
  });
}

async function fetchText(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 EncoreBoard/1.0 (portfolio radar)" },
    });
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  }
}

async function officialDatesFor(artistId: string): Promise<Concert[]> {
  if (artistId === "oasis") {
    const html = await fetchText("https://www.oasisinet.com/");
    return html ? parseOasisDates(html) : [];
  }
  if (artistId === "metallica") {
    const html = await fetchText("https://www.metallica.com/tour/");
    return html ? parseMetallicaTourDates(html) : [];
  }
  if (artistId === "robert-plant") {
    const html = await fetchText(
      "https://news.pollstar.com/2026/11/16/robert-plant-expands-2027-tour-with-saving-grace/",
    );
    return html ? parsePlantPollstarDates(html.replace(/<[^>]+>/g, "\n")) : [];
  }
  if (artistId === "eric-clapton") {
    try {
      const response = await fetch(
        "https://rest.bandsintown.com/artists/Eric%20Clapton/events?app_id=js_ericclapton.com&date=upcoming",
        { headers: { "User-Agent": "Mozilla/5.0 EncoreBoard/1.0 (portfolio radar)" } },
      );
      if (!response.ok) return [];
      const events = (await response.json()) as BandsintownEvent[];
      return parseClaptonTourEvents(Array.isArray(events) ? events : []);
    } catch {
      return [];
    }
  }
  return [];
}

function signalId(artistId: string, url: string, title: string): string {
  const raw = `${artistId}|${url}|${title}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  }
  return `${artistId}-${hash.toString(16)}`;
}

function scoreArtistSignals(
  artistId: string,
  items: Array<{ title: string; sourceName: string; sourceUrl: string; publishedAt: string | null }>,
): Signal[] {
  const recent = items.filter((item) => {
    if (!item.publishedAt) return true;
    const ageDays = (Date.now() - Date.parse(item.publishedAt)) / 86_400_000;
    return ageDays <= 365;
  });
  const independent = new Set(recent.map((item) => item.sourceName.toLowerCase())).size;

  return recent
    .map((item) => {
      const sourceKind = classifySource(item);
      const titled = scoreTitle(item.title, sourceKind);
      const breakdown = applyCorroboration(titled, independent);
      return {
        id: signalId(artistId, item.sourceUrl, item.title),
        title: item.title,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        publishedAt: item.publishedAt,
        credibility: breakdown.total,
        breakdown,
      } satisfies Signal;
    })
    .sort((a, b) => b.credibility - a.credibility || (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
    .slice(0, 8);
}

async function readPreviousBoard(): Promise<BandRecord[]> {
  try {
    const raw = await readFile(path.join(process.cwd(), "data", "bands.json"), "utf8");
    const parsed = JSON.parse(raw) as { bands?: BandRecord[] };
    return Array.isArray(parsed.bands) ? parsed.bands : [];
  } catch {
    return [];
  }
}

export async function refreshBoard(options?: {
  ticketmasterKey?: string | null;
  setlistKey?: string | null;
}): Promise<void> {
  assertArtistRegistryIntegrity();
  const ticketmasterKey = options?.ticketmasterKey ?? process.env.TICKETMASTER_API_KEY ?? null;
  const setlistKey = options?.setlistKey ?? process.env.SETLISTFM_API_KEY ?? null;
  const previous = await readPreviousBoard();
  const bands: BandRecord[] = [];

  for (const [index, artist] of ARTISTS.entries()) {
    if (index > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    const news = await fetchArtistNews(artist);
    const signals = scoreArtistSignals(
      artist.id,
      news.filter((item) => !isIrrelevantNoise(item.title, artist.name) && !isTributeListing(item.title, artist)),
    );

    let ticketmasterDates: Concert[] = [];
    let ticketmasterUsDates: Concert[] = [];
    let ticketmasterUsScanned = false;
    if (ticketmasterKey) {
      if (!artist.ticketmasterAttractionId) {
        console.warn(`Ticketmaster skipped for ${artist.id}: no pinned attractionId.`);
      } else {
        try {
          const scanned = await fetchTicketmasterEvents(artist, ticketmasterKey);
          ticketmasterDates = scanned.europe;
          ticketmasterUsDates = scanned.us;
          ticketmasterUsScanned = true;
        } catch (error) {
          console.warn(`Ticketmaster skipped for ${artist.id}:`, error);
        }
      }
    }

    const officialDates = await officialDatesFor(artist.id);
    const previousRecord = previous.find((band) => band.artistId === artist.id);
    const previousDates = previousRecord?.upcoming ?? [];
    const previousUsDates = previousRecord?.upcomingUs ?? [];
    const verifiedDates = officialDates.length > 0 ? officialDates : previousDates;
    const upcoming = upcomingOnly(
      mergeConcertsByDate(
        artist.id,
        [...ticketmasterDates, ...verifiedDates].filter(
          (concert) => !isTributeListing(`${concert.venue} ${artist.name}`, artist),
        ),
      ),
    );
    const usPool = ticketmasterUsScanned
      ? [...previousUsDates, ...ticketmasterUsDates]
      : previousUsDates;
    const upcomingUs = upcomingOnly(
      mergeConcertsByDate(
        artist.id,
        usPool.filter(
          (concert) => !isTributeListing(`${concert.venue} ${concert.tourName ?? ""} ${artist.name}`, artist),
        ),
      ),
    );

    let lastPlayed = lastPlayedFor(artist.id);
    if (!lastPlayed && setlistKey) {
      try {
        lastPlayed = await fetchLastEuropeanSetlist(artist, setlistKey);
      } catch (error) {
        console.warn(`Setlist.fm skipped for ${artist.id}:`, error);
      }
    }

    const status = deriveStatus({ artist, upcoming, signals });
    const { verdict, citations } = buildVerdict({ artist, status, upcoming, signals, lastPlayed });
    const nextOnSaleAt =
      upcoming
        .map((concert) => concert.onSaleAt)
        .filter((value): value is string => Boolean(value))
        .sort()[0] ?? null;

    bands.push({
      artistId: artist.id,
      status,
      verdict,
      credibility: signals[0]?.credibility ?? null,
      citations,
      upcoming,
      upcomingUs,
      lastPlayed,
      lastUsShow: lastUsShowFor(artist.id),
      signals,
      nextOnSaleAt,
    });

    console.log(
      `${artist.name}: ${status} · ${upcoming.length} EU dates · ${upcomingUs.length} US dates · ${signals.length} signals · TM ${ticketmasterDates.length + ticketmasterUsDates.length}`,
    );
  }

  const payload = bandsFileSchema.parse({
    scannedAt: new Date().toISOString(),
    ticketmasterUsed: Boolean(ticketmasterKey),
    bands,
  });

  const outPath = path.join(process.cwd(), "data", "bands.json");
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

export async function readExistingBoard() {
  const raw = await readFile(path.join(process.cwd(), "data", "bands.json"), "utf8");
  return bandsFileSchema.parse(JSON.parse(raw));
}

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import historyFile from "../../config/history.json";
import { ARTISTS, assertArtistRegistryIntegrity } from "./artists";
import {
  applyCorroboration,
  classifySource,
  isIrrelevantNoise,
  scoreTitle,
} from "./credibility";
import { dedupeConcerts, parseMetallicaTourDates, parseOasisDates, parsePlantPollstarDates, upcomingOnly } from "./dates";
import { fetchArtistNews } from "./news";
import { bandsFileSchema, lastPlayedSchema, type BandRecord, type Concert, type LastPlayed, type Signal } from "./schema";
import { buildVerdict, deriveStatus } from "./status";
import { fetchTicketmasterEvents } from "./ticketmaster";

type HistoryFile = {
  lastPlayed: Array<LastPlayed & { artistId: string }>;
};

const HISTORY = historyFile as HistoryFile;

function lastPlayedFor(artistId: string): LastPlayed | null {
  const row = HISTORY.lastPlayed.find((item) => item.artistId === artistId);
  if (!row) return null;
  return lastPlayedSchema.parse({
    date: row.date,
    venue: row.venue,
    city: row.city,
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

export async function refreshBoard(options?: { ticketmasterKey?: string | null }): Promise<void> {
  assertArtistRegistryIntegrity();
  const ticketmasterKey = options?.ticketmasterKey ?? process.env.TICKETMASTER_API_KEY ?? null;
  const bands: BandRecord[] = [];

  for (const [index, artist] of ARTISTS.entries()) {
    if (index > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    const news = await fetchArtistNews(artist);
    const signals = scoreArtistSignals(
      artist.id,
      news.filter((item) => !isIrrelevantNoise(item.title, artist.name)),
    );

    let ticketmasterDates: Concert[] = [];
    if (ticketmasterKey) {
      try {
        ticketmasterDates = await fetchTicketmasterEvents(artist, ticketmasterKey);
      } catch (error) {
        console.warn(`Ticketmaster skipped for ${artist.id}:`, error);
      }
    }

    const officialDates = await officialDatesFor(artist.id);
    const upcoming = upcomingOnly(dedupeConcerts([...ticketmasterDates, ...officialDates]));
    const lastPlayed = lastPlayedFor(artist.id);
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
      lastPlayed,
      signals,
      nextOnSaleAt,
    });

    console.log(
      `${artist.name}: ${status} · ${upcoming.length} EU dates · ${signals.length} signals · TM ${ticketmasterDates.length}`,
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

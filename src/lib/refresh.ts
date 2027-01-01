import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import historyFile from "../../config/history.json";
import { ARTISTS, assertArtistRegistryIntegrity } from "./artists";
import {
  carryDisplayNamesFromPrevious,
  carrySoldOutFromPrevious,
  isTicketmasterConcert,
  isTributeListing,
  mergeConcertsByDate,
  normalizeCity,
  reconcileUsDatesAfterTicketmasterScan,
} from "./authenticity";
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
  type BandStatus,
  type Concert,
  type LastPlayed,
  type LastUsShow,
  type Signal,
} from "./schema";
import { fetchLastEuropeanSetlist } from "./setlistfm";
import { buildVerdict, deriveStatus } from "./status";
import { computeActPrediction, type PredictionLogEntry } from "./prediction";
import { fetchTicketmasterEvents, TicketmasterHttpError } from "./ticketmaster";

type HistoryFile = {
  lastPlayed: Array<LastPlayed & { artistId: string }>;
  lastUsShow: Array<LastUsShow & { artistId: string }>;
};

const HISTORY = historyFile as HistoryFile;

export type TicketmasterActResult =
  | { outcome: "ok" }
  | { outcome: "failed"; httpStatus: number | null }
  | { outcome: "skipped_no_id" }
  | { outcome: "skipped_no_key" };

export type ActScanSummary = {
  artistId: string;
  name: string;
  datesAdded: number;
  datesRemoved: number;
  soldOutChanged: number;
  statusChanged: boolean;
  previousStatus: BandStatus | null;
  status: BandStatus;
  signalCount: number;
  upcomingCount: number;
  upcomingUsCount: number;
  ticketmaster: TicketmasterActResult;
};

export type BoardScanSummary = {
  scannedAt: string;
  ticketmasterUsed: boolean;
  acts: ActScanSummary[];
};

export type TicketmasterScanRollup = {
  ok: number;
  failed: number;
  attempted: number;
  httpStatuses: number[];
};

export function ticketmasterHttpStatus(error: unknown): number | null {
  if (error instanceof TicketmasterHttpError) return error.status;
  if (!(error instanceof Error)) return null;
  const match = error.message.match(/Ticketmaster failed for [^:]+: (\d{3})\b/);
  return match ? Number(match[1]) : null;
}

export function summarizeTicketmasterScan(acts: ActScanSummary[]): TicketmasterScanRollup {
  let ok = 0;
  let failed = 0;
  const statusSet = new Set<number>();

  for (const act of acts) {
    if (act.ticketmaster.outcome === "ok") {
      ok += 1;
      continue;
    }
    if (act.ticketmaster.outcome === "failed") {
      failed += 1;
      if (act.ticketmaster.httpStatus != null) statusSet.add(act.ticketmaster.httpStatus);
    }
  }

  return {
    ok,
    failed,
    attempted: ok + failed,
    httpStatuses: [...statusSet].sort((a, b) => a - b),
  };
}

export function formatTicketmasterSummaryLine(acts: ActScanSummary[]): string {
  const keyUsed = acts.some((act) => act.ticketmaster.outcome !== "skipped_no_key");
  if (!keyUsed) return "Ticketmaster: key not used";

  const { ok, failed, httpStatuses } = summarizeTicketmasterScan(acts);
  const codes = httpStatuses.length > 0 ? ` (HTTP ${httpStatuses.join(", ")})` : "";
  return `Ticketmaster: ok for ${ok} acts, failed for ${failed} acts${codes}`;
}

export function formatTicketmasterFailureWarning(acts: ActScanSummary[]): string | null {
  const { failed, attempted, httpStatuses } = summarizeTicketmasterScan(acts);
  if (failed === 0) return null;
  const codes = httpStatuses.length > 0 ? `HTTP ${httpStatuses.join(", ")}` : "unknown HTTP status";
  return `⚠️ Ticketmaster failed for ${failed} of ${attempted} acts (${codes}). Dates for those acts were kept from the previous scan.`;
}

export function emitTicketmasterFailureAnnotation(acts: ActScanSummary[]): void {
  const warning = formatTicketmasterFailureWarning(acts);
  if (!warning) return;
  // GitHub Actions picks this up as a workflow warning without failing the job.
  console.warn(`::warning::${warning}`);
}

export const SCAN_SUMMARY_PATH = path.join(process.cwd(), "scan-summary.md");
export const PREDICTIONS_LOG_PATH = path.join(process.cwd(), "data", "predictions-log.json");

async function appendPredictionsLog(entries: PredictionLogEntry[]): Promise<void> {
  if (entries.length === 0) return;
  let existing: PredictionLogEntry[] = [];
  try {
    const raw = await readFile(PREDICTIONS_LOG_PATH, "utf8");
    const parsed = JSON.parse(raw) as { entries?: PredictionLogEntry[] };
    if (Array.isArray(parsed.entries)) existing = parsed.entries;
  } catch {
    existing = [];
  }
  await mkdir(path.dirname(PREDICTIONS_LOG_PATH), { recursive: true });
  await writeFile(
    PREDICTIONS_LOG_PATH,
    `${JSON.stringify({ entries: [...existing, ...entries] }, null, 2)}\n`,
    "utf8",
  );
}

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

function concertKey(concert: Pick<Concert, "date" | "city">): string {
  return `${concert.date}|${normalizeCity(concert.city)}`;
}

export function diffActDates(
  previousUpcoming: Concert[],
  previousUs: Concert[],
  nextUpcoming: Concert[],
  nextUs: Concert[],
): Pick<ActScanSummary, "datesAdded" | "datesRemoved" | "soldOutChanged"> {
  const previous = [...previousUpcoming, ...previousUs];
  const next = [...nextUpcoming, ...nextUs];
  const previousByKey = new Map(previous.map((concert) => [concertKey(concert), concert]));
  const nextByKey = new Map(next.map((concert) => [concertKey(concert), concert]));

  let datesAdded = 0;
  let datesRemoved = 0;
  let soldOutChanged = 0;

  for (const [key, concert] of nextByKey) {
    const prior = previousByKey.get(key);
    if (!prior) {
      datesAdded += 1;
      continue;
    }
    if (prior.soldOut !== concert.soldOut) {
      soldOutChanged += 1;
    }
  }
  for (const key of previousByKey.keys()) {
    if (!nextByKey.has(key)) datesRemoved += 1;
  }

  return { datesAdded, datesRemoved, soldOutChanged };
}

export function formatScanSummaryMarkdown(summary: BoardScanSummary): string {
  const warning = formatTicketmasterFailureWarning(summary.acts);
  const lines: string[] = [];
  if (warning) {
    lines.push(warning, "");
  }
  lines.push(
    `# Board scan ${summary.scannedAt.slice(0, 10)}`,
    "",
    `Scanned at: ${summary.scannedAt}`,
    formatTicketmasterSummaryLine(summary.acts),
    "",
    "## Per act",
    "",
  );

  for (const act of summary.acts) {
    const statusBit = act.statusChanged
      ? `status ${act.previousStatus ?? "∅"} → ${act.status}`
      : `status ${act.status} (unchanged)`;
    lines.push(
      `- **${act.name}** (\`${act.artistId}\`): +${act.datesAdded} / −${act.datesRemoved} dates, ${act.soldOutChanged} sold-out flips, ${statusBit}, ${act.signalCount} signals, ${act.upcomingCount} EU+UK / ${act.upcomingUsCount} US upcoming`,
    );
  }

  lines.push("");
  return lines.join("\n");
}

export async function writeScanSummary(summary: BoardScanSummary, outPath = SCAN_SUMMARY_PATH): Promise<string> {
  const markdown = formatScanSummaryMarkdown(summary);
  await writeFile(outPath, markdown, "utf8");
  return markdown;
}

export async function refreshBoard(options?: {
  ticketmasterKey?: string | null;
  setlistKey?: string | null;
}): Promise<BoardScanSummary> {
  assertArtistRegistryIntegrity();
  const ticketmasterKey = options?.ticketmasterKey ?? process.env.TICKETMASTER_API_KEY ?? null;
  const setlistKey = options?.setlistKey ?? process.env.SETLISTFM_API_KEY ?? null;
  const previous = await readPreviousBoard();
  const bands: BandRecord[] = [];
  const actSummaries: ActScanSummary[] = [];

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
    let ticketmasterScanned = false;
    let ticketmaster: TicketmasterActResult = { outcome: "skipped_no_key" };
    if (ticketmasterKey) {
      if (!artist.ticketmasterAttractionId) {
        console.warn(`Ticketmaster skipped for ${artist.id}: no pinned attractionId.`);
        ticketmaster = { outcome: "skipped_no_id" };
      } else {
        try {
          const scanned = await fetchTicketmasterEvents(artist, ticketmasterKey);
          ticketmasterDates = scanned.europe;
          ticketmasterUsDates = scanned.us;
          ticketmasterScanned = true;
          ticketmaster = { outcome: "ok" };
        } catch (error) {
          console.warn(`Ticketmaster skipped for ${artist.id}:`, error);
          ticketmaster = { outcome: "failed", httpStatus: ticketmasterHttpStatus(error) };
        }
      }
    }

    const officialDates = await officialDatesFor(artist.id);
    const previousRecord = previous.find((band) => band.artistId === artist.id);
    const previousDates = previousRecord?.upcoming ?? [];
    const previousUsDates = previousRecord?.upcomingUs ?? [];
    const previousNonTmDates = previousDates.filter((concert) => !isTicketmasterConcert(concert));
    // Fresh official pages win when present. After a successful TM fetch, drop stale TM-sourced
    // EU/UK rows from the previous board so cancelled listings can clear (official rows kept).
    const verifiedDates =
      officialDates.length > 0 ? officialDates : ticketmasterScanned ? previousNonTmDates : previousDates;
    const upcoming = upcomingOnly(
      mergeConcertsByDate(
        artist.id,
        // Fresh Ticketmaster rows come last for ticket URL / on-sale metadata.
        // soldOut and display names (tour/venue/city) are carried from previous board data.
        carryDisplayNamesFromPrevious(
          previousDates,
          carrySoldOutFromPrevious(
            previousDates,
            [...verifiedDates, ...ticketmasterDates].filter(
              (concert) => !isTributeListing(`${concert.venue} ${artist.name}`, artist),
            ),
          ),
        ),
      ),
    );
    const usPool = carryDisplayNamesFromPrevious(
      previousUsDates,
      carrySoldOutFromPrevious(
        previousUsDates,
        reconcileUsDatesAfterTicketmasterScan(
          previousUsDates,
          ticketmasterUsDates,
          ticketmasterScanned,
        ).filter(
          (concert) => !isTributeListing(`${concert.venue} ${concert.tourName ?? ""} ${artist.name}`, artist),
        ),
      ),
    );
    const upcomingUs = upcomingOnly(mergeConcertsByDate(artist.id, usPool));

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
    const lastUsShow = lastUsShowFor(artist.id);
    const prediction = computeActPrediction({
      artist,
      status,
      signals,
      lastPlayed,
      lastUsShow,
    });

    bands.push({
      artistId: artist.id,
      status,
      verdict,
      credibility: signals[0]?.credibility ?? null,
      citations,
      upcoming,
      upcomingUs,
      lastPlayed,
      lastUsShow,
      signals,
      nextOnSaleAt,
      prediction,
    });

    const dateDiff = diffActDates(
      previousRecord?.upcoming ?? [],
      previousRecord?.upcomingUs ?? [],
      upcoming,
      upcomingUs,
    );
    const previousStatus = previousRecord?.status ?? null;
    actSummaries.push({
      artistId: artist.id,
      name: artist.name,
      ...dateDiff,
      statusChanged: previousStatus !== status,
      previousStatus,
      status,
      signalCount: signals.length,
      upcomingCount: upcoming.length,
      upcomingUsCount: upcomingUs.length,
      ticketmaster,
    });

    console.log(
      `${artist.name}: ${status} · ${upcoming.length} EU dates · ${upcomingUs.length} US dates · ${signals.length} signals · TM ${ticketmasterDates.length + ticketmasterUsDates.length} · +${dateDiff.datesAdded}/−${dateDiff.datesRemoved} dates · ${dateDiff.soldOutChanged} sold-out flips`,
    );
  }

  const scannedAt = new Date().toISOString();
  const payload = bandsFileSchema.parse({
    scannedAt,
    ticketmasterUsed: Boolean(ticketmasterKey),
    bands,
  });

  const outPath = path.join(process.cwd(), "data", "bands.json");
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  const predictionLogEntries: PredictionLogEntry[] = bands
    .filter((band) => band.prediction)
    .map((band) => ({
      artistId: band.artistId,
      question: band.prediction!.question,
      score: band.prediction!.score,
      computedAt: band.prediction!.computedAt,
      why: band.prediction!.why,
      inputs: band.prediction!.inputs,
    }));
  await appendPredictionsLog(predictionLogEntries);

  const summary: BoardScanSummary = {
    scannedAt,
    ticketmasterUsed: Boolean(ticketmasterKey),
    acts: actSummaries,
  };
  emitTicketmasterFailureAnnotation(summary.acts);
  const markdown = await writeScanSummary(summary);
  console.log("\nScan summary\n");
  console.log(markdown.trimEnd());

  return summary;
}

export async function readExistingBoard() {
  const raw = await readFile(path.join(process.cwd(), "data", "bands.json"), "utf8");
  return bandsFileSchema.parse(JSON.parse(raw));
}

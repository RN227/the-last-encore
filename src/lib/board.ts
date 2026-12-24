import bandsFile from "../../data/bands.json";
import { getArtistById, visibleArtists } from "./artists";
import { bandsFileSchema, type BandRecord, type BandStatus } from "./schema";

export function loadBoard() {
  const parsed = bandsFileSchema.parse(bandsFile);
  return parsed;
}

export function getBandRecord(artistId: string): BandRecord | undefined {
  return loadBoard().bands.find((band) => band.artistId === artistId);
}

export function boardCards() {
  const board = loadBoard();
  return visibleArtists().map((artist) => {
    const record = board.bands.find((band) => band.artistId === artist.id);
    if (!record) {
      throw new Error(`Missing scanned data for ${artist.id}`);
    }
    return { artist, record };
  });
}

export function statusLabel(status: BandStatus): string {
  switch (status) {
    case "touring":
    case "on_sale":
      return "On Tour in Europe";
    case "rumour":
      return "Rumour Heating Up";
    case "quiet":
      return "Quiet";
  }
}

export function watchLabel(watchType: "active" | "reunion"): string {
  return watchType === "reunion" ? "Reunion Watch" : "Active";
}

export function formatScanTime(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

export function formatDisplayDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatLastEuropeanCard(isoDate: string, city: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  const monthYear = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  return `Last EU · ${monthYear}, ${city}`;
}

export function upcomingYears(dates: Array<{ date: string }>): string[] {
  return [...new Set(dates.map((item) => item.date.slice(0, 4)))].sort();
}

export function formatYearSpan(years: string[]): string {
  if (years.length === 0) return "";
  if (years.length === 1) return years[0];
  return `${years[0]}–${years[years.length - 1]}`;
}

export function formatUpcomingDateCount(dates: Array<{ date: string }>): string {
  const noun = dates.length === 1 ? "date" : "dates";
  const years = formatYearSpan(upcomingYears(dates));
  return years ? `${dates.length} ${noun} in ${years}` : `${dates.length} ${noun}`;
}

export function formatMastheadKicker(
  cards: Array<{ record: Pick<BandRecord, "status" | "upcoming"> }>,
): string {
  const touring = cards.filter(({ record }) => record.status === "touring" || record.status === "on_sale");
  const dates = touring.flatMap(({ record }) => record.upcoming);
  const years = formatYearSpan(upcomingYears(dates));
  const dateNoun = dates.length === 1 ? "DATE" : "DATES";
  const yearBit = years ? ` IN ${years}` : "";
  return `${touring.length} ON TOUR · ${dates.length} ${dateNoun}${yearBit}`;
}

// Names taken only from verified tour data already stored in this repo.
const VERIFIED_TOUR_NAMES: Record<string, string> = {
  oasis: "Live '27",
  "robert-plant": "Robert Plant and Saving Grace",
  "eric-clapton": "European Tour 2027",
};

export function verifiedTourName(artistId: string, status: BandStatus): string | null {
  if (status !== "touring" && status !== "on_sale") return null;
  return VERIFIED_TOUR_NAMES[artistId] ?? null;
}

export function datesSectionTitle(artistId: string, status: BandStatus): string {
  return verifiedTourName(artistId, status) ?? "Tour dates";
}

export function artistName(id: string): string {
  return getArtistById(id)?.name ?? id;
}

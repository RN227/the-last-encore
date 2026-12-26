import bandsFile from "../../data/bands.json";
import { getArtistById, visibleArtists } from "./artists";
import { bandsFileSchema, type Artist, type BandRecord, type BandStatus, type Concert } from "./schema";
import { deriveStatus } from "./status";

export type BoardRegion = "europe" | "us";

export type RegionCard = {
  artist: Artist;
  record: BandRecord;
  status: BandStatus;
  dates: Concert[];
};

export function loadBoard() {
  const parsed = bandsFileSchema.parse(bandsFile);
  return parsed;
}

export function getBandRecord(artistId: string): BandRecord | undefined {
  return loadBoard().bands.find((band) => band.artistId === artistId);
}

export function parseBoardRegion(value: string | string[] | undefined): BoardRegion {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "us" ? "us" : "europe";
}

export function regionHref(pathname: string, region: BoardRegion): string {
  return region === "us" ? `${pathname}?region=us` : pathname;
}

export function datesForRegion(record: BandRecord, region: BoardRegion): Concert[] {
  return region === "us" ? record.upcomingUs : record.upcoming;
}

export function statusForRegion(artist: Artist, record: BandRecord, region: BoardRegion): BandStatus {
  const dates = datesForRegion(record, region);
  if (dates.length > 0) {
    return deriveStatus({ artist, upcoming: dates, signals: [] });
  }
  if (region === "europe" && record.status === "rumour") return "rumour";
  return "quiet";
}

export function boardCards(region: BoardRegion = "europe"): RegionCard[] {
  const board = loadBoard();
  return visibleArtists().map((artist) => {
    const record = board.bands.find((band) => band.artistId === artist.id);
    if (!record) {
      throw new Error(`Missing scanned data for ${artist.id}`);
    }
    return {
      artist,
      record,
      status: statusForRegion(artist, record, region),
      dates: datesForRegion(record, region),
    };
  });
}

export function otherRegionJump(
  record: BandRecord,
  region: BoardRegion,
): { region: BoardRegion; label: string } | null {
  const other: BoardRegion = region === "us" ? "europe" : "us";
  const count = datesForRegion(record, other).length;
  if (count === 0) return null;
  const noun = count === 1 ? "date" : "dates";
  const place = other === "us" ? "US" : "EU + UK";
  return {
    region: other,
    label: `${count} verified ${noun} in ${place} →`,
  };
}

export function statusLabel(status: BandStatus, region: BoardRegion = "europe"): string {
  switch (status) {
    case "touring":
    case "on_sale":
      return region === "us" ? "On Tour in US" : "On Tour in Europe";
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
  return formatLastShowCard("europe", isoDate, city);
}

export function formatLastShowCard(region: BoardRegion, isoDate: string, city: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  const monthYear = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  const label = region === "us" ? "Last US" : "Last EU";
  return `${label} · ${monthYear}, ${city}`;
}

export function lastShowForRegion(
  record: BandRecord,
  region: BoardRegion,
): BandRecord["lastPlayed"] | BandRecord["lastUsShow"] {
  return region === "us" ? record.lastUsShow : record.lastPlayed;
}

export function lastShowCardLine(record: BandRecord, region: BoardRegion): string {
  const show = lastShowForRegion(record, region);
  if (!show) return "Quiet";
  return formatLastShowCard(region, show.date, show.city);
}

export function lastPlayedHeading(region: BoardRegion): string {
  return region === "us" ? "Last played in US" : "Last played in Europe";
}

export function missingLastShowCopy(region: BoardRegion): string {
  return region === "us" ? "No verified US appearance is on file." : "No verified European appearance is on file.";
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

export function formatMastheadKicker(cards: Array<{ status: BandStatus; dates: Array<{ date: string }> }>): string {
  const touring = cards.filter((card) => card.status === "touring" || card.status === "on_sale");
  const dates = touring.flatMap((card) => card.dates);
  const years = formatYearSpan(upcomingYears(dates));
  const dateNoun = dates.length === 1 ? "DATE" : "DATES";
  const yearBit = years ? ` IN ${years}` : "";
  return `${touring.length} ON TOUR · ${dates.length} ${dateNoun}${yearBit}`;
}

export function quietDatesCopy(region: BoardRegion): string {
  return region === "us" ? "No verified US dates announced." : "No verified European dates announced.";
}

export function nextDateLabel(region: BoardRegion): string {
  return region === "us" ? "Next US date" : "Next EU date";
}

// Names taken only from verified tour data already stored in this repo.
const VERIFIED_TOUR_NAMES: Record<string, Partial<Record<BoardRegion, string>>> = {
  oasis: { europe: "Live '27", us: "Live '27" },
  "robert-plant": { europe: "Robert Plant and Saving Grace" },
  "eric-clapton": { europe: "European Tour 2027" },
  metallica: { us: "Life Burns Faster (Sphere) & M72 World Tour" },
};

export function verifiedTourName(artistId: string, status: BandStatus, region: BoardRegion = "europe"): string | null {
  if (status !== "touring" && status !== "on_sale") return null;
  return VERIFIED_TOUR_NAMES[artistId]?.[region] ?? null;
}

export function datesSectionTitle(artistId: string, status: BandStatus, region: BoardRegion = "europe"): string {
  return verifiedTourName(artistId, status, region) ?? "Tour dates";
}

export function artistName(id: string): string {
  return getArtistById(id)?.name ?? id;
}

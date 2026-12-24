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

export function artistName(id: string): string {
  return getArtistById(id)?.name ?? id;
}

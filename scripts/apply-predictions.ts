import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ARTISTS, assertArtistRegistryIntegrity } from "../src/lib/artists";
import { computeBandPrediction, predictionLogEntries, type PredictionLogEntry } from "../src/lib/prediction";
import { bandsFileSchema } from "../src/lib/schema";

const BOARD_PATH = path.join(process.cwd(), "data", "bands.json");
const LOG_PATH = path.join(process.cwd(), "data", "predictions-log.json");

async function main() {
  assertArtistRegistryIntegrity();
  const now = new Date("2027-01-01T12:26:29.853Z");
  const raw = await readFile(BOARD_PATH, "utf8");
  const board = bandsFileSchema.parse(JSON.parse(raw));

  const bands = board.bands.map((record) => {
    const artist = ARTISTS.find((item) => item.id === record.artistId);
    if (!artist) throw new Error(`Missing artist ${record.artistId}`);
    const prediction = computeBandPrediction({
      artist,
      status: record.status,
      signals: record.signals,
      lastPlayed: record.lastPlayed,
      lastUsShow: record.lastUsShow,
      upcoming: record.upcoming,
      upcomingUs: record.upcomingUs,
      now,
    });
    return { ...record, prediction };
  });

  const payload = bandsFileSchema.parse({
    ...board,
    bands,
  });
  await writeFile(BOARD_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  const entries = bands.flatMap((band) => predictionLogEntries(band.artistId, band.prediction ?? null));

  let existing: PredictionLogEntry[] = [];
  try {
    const logRaw = await readFile(LOG_PATH, "utf8");
    const parsed = JSON.parse(logRaw) as { entries?: PredictionLogEntry[] };
    if (Array.isArray(parsed.entries)) existing = parsed.entries;
  } catch {
    existing = [];
  }
  await mkdir(path.dirname(LOG_PATH), { recursive: true });
  await writeFile(LOG_PATH, `${JSON.stringify({ entries: [...existing, ...entries] }, null, 2)}\n`, "utf8");

  for (const entry of entries) {
    console.log(`${entry.artistId} [${entry.region}]: ${entry.score}% · ${entry.why}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

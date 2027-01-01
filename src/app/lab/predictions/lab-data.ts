import { getArtistById } from "@/lib/artists";
import { getBandRecord } from "@/lib/board";
import type { RegionalPrediction } from "@/lib/prediction";

export type LabScoreCell =
  | {
      kind: "score";
      regionKey: "europe" | "us" | "global";
      regionLabel: string;
      questionLabel: string;
      score: number;
      reasons: string[];
      inputs: RegionalPrediction["inputs"];
    }
  | {
      kind: "on_tour";
      regionKey: "europe" | "us";
      regionLabel: string;
    };

export type LabAct = {
  id: string;
  name: string;
  slug: string;
  watchType: "active" | "reunion";
  statusLabel: string;
  artworkUrl: string;
  artworkColor: string;
  cells: LabScoreCell[];
};

function questionLabel(scope: "europe" | "us" | "global"): string {
  if (scope === "global") return "Reunion · next 12 months";
  if (scope === "us") return "US tour · next 12 months";
  return "Europe tour · next 12 months";
}

function regionLabel(scope: "europe" | "us" | "global"): string {
  if (scope === "global") return "Reunion";
  if (scope === "us") return "US";
  return "EU";
}

function scoreCell(row: RegionalPrediction): LabScoreCell {
  return {
    kind: "score",
    regionKey: row.scope,
    regionLabel: regionLabel(row.scope),
    questionLabel: questionLabel(row.scope),
    score: row.score,
    reasons: row.reasons,
    inputs: row.inputs,
  };
}

export function buildLabActs(): LabAct[] {
  const ids = ["mark-knopfler", "metallica", "pink-floyd"] as const;
  return ids.map((id) => {
    const artist = getArtistById(id);
    const record = getBandRecord(id);
    if (!artist || !record) throw new Error(`Missing lab act ${id}`);
    const prediction = record.prediction ?? null;
    const cells: LabScoreCell[] = [];

    if (artist.watchType === "reunion") {
      if (prediction?.global) cells.push(scoreCell(prediction.global));
    } else {
      if (prediction?.europe) {
        cells.push(scoreCell(prediction.europe));
      } else if (record.upcoming.length > 0) {
        cells.push({ kind: "on_tour", regionKey: "europe", regionLabel: "EU" });
      }

      if (prediction?.us) {
        cells.push(scoreCell(prediction.us));
      } else if (record.upcomingUs.length > 0) {
        cells.push({ kind: "on_tour", regionKey: "us", regionLabel: "US" });
      }
    }

    return {
      id: artist.id,
      name: artist.name,
      slug: artist.slug,
      watchType: artist.watchType,
      statusLabel: record.status === "quiet" ? "Quiet" : record.status,
      artworkUrl: artist.artwork.squareUrl,
      artworkColor: artist.artwork.dominantColor,
      cells,
    };
  });
}

export type FactorRow = {
  label: string;
  detail: string;
  delta: number;
  tone: "up" | "down" | "flat";
};

export function factorRows(cell: Extract<LabScoreCell, { kind: "score" }>): FactorRow[] {
  const { inputs } = cell;
  return [
    {
      label: "Base rate",
      detail: "from last show in this region",
      delta: inputs.baseRate,
      tone: "up",
    },
    {
      label: "Signal heat",
      detail: "decayed press credibility",
      delta: inputs.signalHeat,
      tone: inputs.signalHeat > 0 ? "up" : "flat",
    },
    {
      label: "Corroboration",
      detail: "independent major sources",
      delta: inputs.corroborationBonus,
      tone: inputs.corroborationBonus > 0 ? "up" : "flat",
    },
    {
      label: "Retirement / never-again",
      detail: "history or recent press language",
      delta: -inputs.retirementPenalty,
      tone: inputs.retirementPenalty > 0 ? "down" : "flat",
    },
  ];
}

export function chipLabel(cell: LabScoreCell): string {
  if (cell.kind === "on_tour") return `${cell.regionLabel} On tour`;
  if (cell.regionKey === "global") return `Reunion ${cell.score}%`;
  return `${cell.regionLabel} ${cell.score}%`;
}

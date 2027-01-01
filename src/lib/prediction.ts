import type { Artist, BandStatus, LastPlayed, LastUsShow, Signal, WatchType } from "./schema";

/** Exponential half-life for press-signal recency decay. */
export const PREDICTION_HALF_LIFE_DAYS = 45;

/** Never claim certainty. */
export const PREDICTION_SCORE_FLOOR = 3;
export const PREDICTION_SCORE_CEILING = 95;

const MAJOR_SOURCE_KINDS = new Set([
  "major_music_press",
  "official_artist_site",
  "regional_promoter",
  "ticketmaster_with_onsale",
  "ticketmaster_no_onsale",
]);

const RETIREMENT_PATTERN =
  /\b(retir(ed|ement)|never (again|tour|reunite)|stopped touring|no (plans? to )?(reun|tour)|ruled out|won't reunite|will not reunite|one-off was always|always (his|my) plan)\b/i;

export type PredictionInputsSummary = {
  watchType: WatchType;
  baseRate: number;
  signalHeat: number;
  corroborationBonus: number;
  retirementPenalty: number;
  lastShowDaysAgo: number | null;
  majorPressLast30Days: number;
  independentMajorSources: number;
  halfLifeDays: number;
};

export type ActPrediction = {
  score: number;
  question: string;
  why: string;
  reasons: string[];
  computedAt: string;
  inputs: PredictionInputsSummary;
};

export type PredictionLogEntry = {
  artistId: string;
  question: string;
  score: number;
  computedAt: string;
  why: string;
  inputs: PredictionInputsSummary;
};

export function isPredictionEligible(artist: Artist, status: BandStatus): boolean {
  if (artist.watchType === "reunion") return true;
  return status !== "touring" && status !== "on_sale";
}

export function predictionQuestion(watchType: WatchType): string {
  return watchType === "reunion"
    ? "Chance of a reunion being announced in the next 12 months"
    : "Chance of a tour being announced in the next 12 months";
}

export function predictionCardLabel(score: number): string {
  return `${score}% comeback chance`;
}

export function daysBetween(isoDate: string, now: Date): number {
  const day = isoDate.slice(0, 10);
  const then = Date.parse(`${day}T00:00:00.000Z`);
  if (!Number.isFinite(then)) return 0;
  return Math.max(0, (now.getTime() - then) / 86_400_000);
}

export function recencyDecay(ageDays: number, halfLifeDays = PREDICTION_HALF_LIFE_DAYS): number {
  if (ageDays <= 0) return 1;
  return 0.5 ** (ageDays / halfLifeDays);
}

export function clampPredictionScore(value: number): number {
  return Math.max(PREDICTION_SCORE_FLOOR, Math.min(PREDICTION_SCORE_CEILING, Math.round(value)));
}

function mostRecentShowDate(lastPlayed: LastPlayed | null, lastUsShow: LastUsShow): string {
  if (!lastPlayed) return lastUsShow.date;
  return lastPlayed.date >= lastUsShow.date ? lastPlayed.date : lastUsShow.date;
}

/** Base rate from time since the most recent live show on file. */
export function baseRateFromLastShow(watchType: WatchType, lastShowDaysAgo: number | null): number {
  if (lastShowDaysAgo == null) return watchType === "reunion" ? 5 : 10;

  if (watchType === "reunion") {
    if (lastShowDaysAgo < 1_825) return 14;
    if (lastShowDaysAgo < 3_650) return 11;
    if (lastShowDaysAgo < 7_300) return 8;
    if (lastShowDaysAgo < 10_950) return 6;
    return 5;
  }

  if (lastShowDaysAgo < 180) return 32;
  if (lastShowDaysAgo < 365) return 28;
  if (lastShowDaysAgo < 730) return 22;
  if (lastShowDaysAgo < 1_460) return 16;
  if (lastShowDaysAgo < 2_555) return 12;
  return 8;
}

function signalAgeDays(signal: Signal, now: Date): number {
  if (!signal.publishedAt) return 365;
  const age = (now.getTime() - Date.parse(signal.publishedAt)) / 86_400_000;
  return Number.isFinite(age) ? Math.max(0, age) : 365;
}

function isMajorSignal(signal: Signal): boolean {
  return MAJOR_SOURCE_KINDS.has(signal.breakdown.sourceKind);
}

/** Soft-capped heat from decayed signal credibility (0–40). */
export function signalHeatScore(signals: Signal[], now: Date): number {
  const decayed = signals
    .map((signal) => signal.credibility * recencyDecay(signalAgeDays(signal, now)))
    .sort((a, b) => b - a)
    .slice(0, 6);
  const sum = decayed.reduce((total, value) => total + value, 0);
  // Soft saturation keeps small credibility noise from swinging the board.
  return Math.min(40, Math.round(40 * (1 - Math.exp(-sum / 180))));
}

export function corroborationPoints(signals: Signal[], now: Date): { bonus: number; independentMajorSources: number } {
  const recentMajor = signals.filter((signal) => {
    if (!isMajorSignal(signal)) return false;
    return recencyDecay(signalAgeDays(signal, now)) >= 0.25; // roughly last ~90 days
  });
  const independent = new Set(recentMajor.map((signal) => signal.sourceName.toLowerCase())).size;
  return {
    independentMajorSources: independent,
    bonus: Math.min(15, Math.max(0, independent - 1) * 5),
  };
}

export function retirementPenaltyFor(
  watchType: WatchType,
  signals: Signal[],
  lastPlayed: LastPlayed | null,
  lastUsShow: LastUsShow,
  now: Date,
): number {
  let penalty = 0;
  const notes = [lastPlayed?.note, lastUsShow.note].filter(Boolean).join(" ");
  if (RETIREMENT_PATTERN.test(notes)) {
    penalty += watchType === "reunion" ? 12 : 8;
  }

  const recentDenial = signals.some((signal) => {
    if (!RETIREMENT_PATTERN.test(signal.title)) return false;
    if (!isMajorSignal(signal) && signal.breakdown.sourceKind !== "small_blog") return false;
    return recencyDecay(signalAgeDays(signal, now)) >= 0.25;
  });
  if (recentDenial) penalty += 25;

  return Math.min(25, penalty);
}

export function majorPressCountLastDays(signals: Signal[], now: Date, withinDays: number): number {
  return signals.filter((signal) => {
    if (signal.breakdown.sourceKind !== "major_music_press" && signal.breakdown.sourceKind !== "official_artist_site") {
      return false;
    }
    return signalAgeDays(signal, now) <= withinDays;
  }).length;
}

export function formatLastShowAge(daysAgo: number | null): string | null {
  if (daysAgo == null) return null;
  const months = Math.max(1, Math.round(daysAgo / 30.4375));
  if (months < 18) return `last show ${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.round(daysAgo / 365.25);
  return `last show ${years} year${years === 1 ? "" : "s"} ago`;
}

function buildReasons(input: {
  watchType: WatchType;
  majorPressLast30Days: number;
  independentMajorSources: number;
  lastShowDaysAgo: number | null;
  retirementPenalty: number;
  signalHeat: number;
}): string[] {
  const reasons: string[] = [];
  if (input.majorPressLast30Days > 0) {
    reasons.push(
      `${input.majorPressLast30Days} major outlet${input.majorPressLast30Days === 1 ? "" : "s"} in the last 30 days`,
    );
  } else if (input.independentMajorSources > 0) {
    reasons.push(
      `${input.independentMajorSources} independent major source${input.independentMajorSources === 1 ? "" : "s"} recently`,
    );
  } else if (input.signalHeat < 8) {
    reasons.push("no recent major-press signals");
  }

  const age = formatLastShowAge(input.lastShowDaysAgo);
  if (age) reasons.push(age);

  if (input.retirementPenalty >= 20) {
    reasons.push("recent retirement or never-again language in press");
  } else if (input.retirementPenalty >= 8) {
    reasons.push("history notes retirement or never-again language");
  }

  if (reasons.length === 0) {
    reasons.push(input.watchType === "reunion" ? "long silence since last reunion show" : "quiet between tour cycles");
  }
  return reasons.slice(0, 4);
}

export function computeActPrediction(input: {
  artist: Artist;
  status: BandStatus;
  signals: Signal[];
  lastPlayed: LastPlayed | null;
  lastUsShow: LastUsShow;
  now?: Date;
}): ActPrediction | null {
  if (!isPredictionEligible(input.artist, input.status)) return null;

  const now = input.now ?? new Date();
  const showDate = mostRecentShowDate(input.lastPlayed, input.lastUsShow);
  const lastShowDaysAgo = Math.round(daysBetween(showDate, now));
  const baseRate = baseRateFromLastShow(input.artist.watchType, lastShowDaysAgo);
  const signalHeat = signalHeatScore(input.signals, now);
  const { bonus: corroborationBonus, independentMajorSources } = corroborationPoints(input.signals, now);
  const retirementPenalty = retirementPenaltyFor(
    input.artist.watchType,
    input.signals,
    input.lastPlayed,
    input.lastUsShow,
    now,
  );
  const majorPressLast30Days = majorPressCountLastDays(input.signals, now, 30);

  const raw = baseRate + signalHeat + corroborationBonus - retirementPenalty;
  const score = clampPredictionScore(raw);
  const reasons = buildReasons({
    watchType: input.artist.watchType,
    majorPressLast30Days,
    independentMajorSources,
    lastShowDaysAgo,
    retirementPenalty,
    signalHeat,
  });

  const inputs: PredictionInputsSummary = {
    watchType: input.artist.watchType,
    baseRate,
    signalHeat,
    corroborationBonus,
    retirementPenalty,
    lastShowDaysAgo,
    majorPressLast30Days,
    independentMajorSources,
    halfLifeDays: PREDICTION_HALF_LIFE_DAYS,
  };

  return {
    score,
    question: predictionQuestion(input.artist.watchType),
    why: reasons.join(" · "),
    reasons,
    computedAt: now.toISOString(),
    inputs,
  };
}

export const PREDICTION_METHODOLOGY_BLURB =
  "Comeback chance is a fixed board formula (not an LLM and not a poll): base rate from time since the last live show, plus decayed press-signal credibility (45-day half-life) and independent major-source corroboration, minus retirement or never-again language, then clamped between 3% and 95%. Our estimate from press signals, not an announcement.";

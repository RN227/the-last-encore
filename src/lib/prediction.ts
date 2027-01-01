import type { Artist, BandStatus, LastPlayed, LastUsShow, Signal, WatchType } from "./schema";

/** Exponential half-life for press-signal recency decay. */
export const PREDICTION_HALF_LIFE_DAYS = 45;

/** Never claim certainty. */
export const PREDICTION_SCORE_FLOOR = 3;
export const PREDICTION_SCORE_CEILING = 95;

export type SignalRegion = "europe" | "us" | "global";
export type PredictionScope = SignalRegion;

const MAJOR_SOURCE_KINDS = new Set([
  "major_music_press",
  "official_artist_site",
  "regional_promoter",
  "ticketmaster_with_onsale",
  "ticketmaster_no_onsale",
]);

const RETIREMENT_PATTERN =
  /\b(retir(ed|ement)|never (again|tour|reunite)|stopped touring|no (plans? to )?(reun|tour)|ruled out|won't reunite|will not reunite|one-off was always|always (his|my) plan)\b/i;

const US_VENUE_PATTERN =
  /\b(sphere|madison square garden|\bmsg\b|fenway|soldier field|metlife|sofi stadium|gillette|camp randall|carter-?finley|allegiant|rose bowl|mohegan sun|united center|soldier field|hard rock stadium|mercedes-benz stadium|nissan stadium|empower field|lumen field|at&t stadium|toyota center|crypto\.com arena|hollywood forum|chase center|ball arena|enterprise center)\b/i;

const US_CITY_PATTERN =
  /\b(new york|los angeles|las vegas|chicago|boston|seattle|denver|dallas|houston|atlanta|miami|philadelphia|detroit|minneapolis|phoenix|san francisco|san diego|nashville|austin|portland|orlando|tampa|charlotte|pittsburgh|cleveland|baltimore|washington(,?\s*d\.?c\.?)?|foxborough|east rutherford|ingleside|uncasville|pasadena|inglewood|glendale|arlington|santa clara)\b/i;

const US_STATE_PATTERN =
  /\b(alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming)\b|\b(A[LKZR]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEHINOST]|N[CDEHJMVY]|O[HKR]|P[AR]|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])\b/;

const US_TOUR_PATTERN =
  /\b(united states|USA|U\.S\.A\.?|U\.S\.?|US(?:\s+tour)?|north americ(?:a|an)(?:\s+tour|\s+stadium)?|american stadium|american arena)\b/i;

const EUROPE_VENUE_PATTERN =
  /\b(wembley|hyde park|royal albert hall|celtic park|the o2|o2 arena|olympiastadion|allianz arena|stade de france|etihad|manchester arena|sse hydro|utilita arena|ao arena|birmingham town hall|bristol beacon|hampton court|london stadium|parc des princes|san siro|estadio|ziggo dome|friends arena|telenor arena|croke park)\b/i;

const EUROPE_CITY_PATTERN =
  /\b(london|manchester|glasgow|birmingham|bristol|liverpool|leeds|sheffield|newcastle|cardiff|dublin|belfast|edinburgh|paris|berlin|munich|hamburg|cologne|frankfurt|amsterdam|rotterdam|brussels|antwerp|vienna|zurich|geneva|stockholm|oslo|copenhagen|helsinki|madrid|barcelona|lisbon|porto|rome|milan|turin|prague|warsaw|budapest|athens|bucharest|zagreb|krakow|lyon|marseille|nice|toulouse|bordeaux|valencia|seville|bilbao|gothenburg|malmo|bergen|tampere|reykjavik|zaragoza|verona|florence|naples|bologna)\b/i;

const EUROPE_COUNTRY_PATTERN =
  /\b(united kingdom|\bUK\b|great britain|england|scotland|wales|northern ireland|ireland|france|germany|spain|italy|netherlands|belgium|portugal|switzerland|austria|sweden|norway|denmark|finland|poland|czech(?:ia| republic)|hungary|greece|romania|bulgaria|croatia|slovakia|slovenia|lithuania|latvia|estonia|luxembourg|malta|cyprus|iceland|europe(?:an)?(?:\s+tour)?|eu tour|uk(?:\s+and\s+ireland)?(?:\s+tour)?|uk and ireland)\b/i;

const GLOBAL_TOUR_PATTERN = /\b(world tour|worldwide|global tour|international tour)\b/i;

export type PredictionInputsSummary = {
  watchType: WatchType;
  scope: PredictionScope;
  baseRate: number;
  signalHeat: number;
  corroborationBonus: number;
  retirementPenalty: number;
  lastShowDaysAgo: number | null;
  majorPressLast90Days: number;
  independentMajorSources: number;
  halfLifeDays: number;
  signalCountUsed: number;
};

export type RegionalPrediction = {
  scope: PredictionScope;
  score: number;
  question: string;
  why: string;
  reasons: string[];
  computedAt: string;
  inputs: PredictionInputsSummary;
};

export type BandPrediction = {
  computedAt: string;
  global: RegionalPrediction | null;
  europe: RegionalPrediction | null;
  us: RegionalPrediction | null;
};

export type PredictionLogEntry = {
  artistId: string;
  region: PredictionScope;
  question: string;
  score: number;
  computedAt: string;
  why: string;
  inputs: PredictionInputsSummary;
};

export function classifySignalRegion(text: string): SignalRegion {
  const haystack = text.replace(/\s+/g, " ").trim();
  if (!haystack) return "global";
  if (GLOBAL_TOUR_PATTERN.test(haystack)) return "global";

  const usHit =
    US_TOUR_PATTERN.test(haystack) ||
    US_VENUE_PATTERN.test(haystack) ||
    US_CITY_PATTERN.test(haystack) ||
    US_STATE_PATTERN.test(haystack);
  const europeHit =
    EUROPE_COUNTRY_PATTERN.test(haystack) ||
    EUROPE_VENUE_PATTERN.test(haystack) ||
    EUROPE_CITY_PATTERN.test(haystack);

  if (usHit && europeHit) return "global";
  if (usHit) return "us";
  if (europeHit) return "europe";
  return "global";
}

export function classifySignal(signal: Pick<Signal, "title" | "sourceName" | "sourceUrl">): SignalRegion {
  return classifySignalRegion(`${signal.title} ${signal.sourceName} ${signal.sourceUrl}`);
}

export function signalsForScope(signals: Signal[], scope: PredictionScope): Signal[] {
  return signals.filter((signal) => {
    const region = classifySignal(signal);
    if (scope === "global") return true;
    return region === scope || region === "global";
  });
}

export function predictionQuestion(watchType: WatchType, scope: PredictionScope): string {
  if (watchType === "reunion" || scope === "global") {
    return "Chance of a reunion being announced in the next 12 months";
  }
  if (scope === "us") {
    return "Chance of a US tour being announced in the next 12 months";
  }
  return "Chance of a Europe/UK tour being announced in the next 12 months";
}

/** Quiet band-page topic copy for the estimate section (not the scoring question). */
export function predictionEstimateTopic(scope: PredictionScope): string {
  if (scope === "global") return "Reunion announced in the next 12 months";
  if (scope === "us") return "US tour in the next 12 months";
  return "Europe tour in the next 12 months";
}

/** Column question under a region label (EUROPE / US / Reunion). */
export function predictionColumnQuestion(scope: PredictionScope): string {
  if (scope === "global") return "Reunion announced in the next 12 months";
  return "Tour announced in the next 12 months";
}

/** Display helper: capitalise the first letter of a reason row. */
export function capitalizeReason(reason: string): string {
  if (!reason) return reason;
  return reason.charAt(0).toUpperCase() + reason.slice(1);
}

/** Compact region label for the Est. header / board chips. */
export function predictionShortLabel(scope: PredictionScope): string {
  if (scope === "global") return "reunion";
  if (scope === "us") return "US";
  return "EU";
}

/** Accessible label for the header Est. anchor. */
export function predictionAriaLabel(rows: RegionalPrediction[]): string {
  if (rows.length === 0) return "Our estimate. See how we score it";
  const parts = rows.map((row) => {
    if (row.scope === "global") return `reunion ${row.score}%`;
    if (row.scope === "us") return `US tour ${row.score}%`;
    return `Europe tour ${row.score}%`;
  });
  return `Our estimate: ${parts.join(", ")}. See how we score it`;
}

/**
 * Low-weight board chip line.
 * Active: "Est. EU 3% · US 3%". Reunion: "Est. 9%".
 */
export function predictionBoardChipLine(rows: RegionalPrediction[]): string {
  if (rows.length === 0) return "";
  if (rows.length === 1 && rows[0]!.scope === "global") {
    return `Est. ${rows[0]!.score}%`;
  }
  return `Est. ${rows.map((row) => `${predictionShortLabel(row.scope)} ${row.score}%`).join(" · ")}`;
}

/** @deprecated Prefer predictionBoardChipLine for multi-region cards. */
export function predictionBoardChip(score: number, scope: PredictionScope): string {
  if (scope === "global") return `Est. ${score}%`;
  return `Est. ${predictionShortLabel(scope)} ${score}%`;
}

/**
 * Band-page estimate rows: reunion → global only; active → europe and/or us.
 * Touring regions are already null in the stored prediction.
 */
export function predictionEstimateRows(
  prediction: BandPrediction | null | undefined,
  watchType: WatchType,
): RegionalPrediction[] {
  if (!prediction) return [];
  if (watchType === "reunion") return prediction.global ? [prediction.global] : [];
  return [prediction.europe, prediction.us].filter((row): row is RegionalPrediction => Boolean(row));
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

function showDateForScope(
  scope: PredictionScope,
  lastPlayed: LastPlayed | null,
  lastUsShow: LastUsShow,
): string {
  if (scope === "europe" && lastPlayed) return lastPlayed.date;
  if (scope === "us") return lastUsShow.date;
  return mostRecentShowDate(lastPlayed, lastUsShow);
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
  return Math.min(40, Math.round(40 * (1 - Math.exp(-sum / 180))));
}

export function corroborationPoints(signals: Signal[], now: Date): { bonus: number; independentMajorSources: number } {
  const recentMajor = signals.filter((signal) => {
    if (!isMajorSignal(signal)) return false;
    return recencyDecay(signalAgeDays(signal, now)) >= 0.25;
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

function pressScopeLabel(scope: PredictionScope): string {
  if (scope === "us") return "US";
  if (scope === "europe") return "Europe";
  return "reunion";
}

function buildReasons(input: {
  scope: PredictionScope;
  watchType: WatchType;
  majorPressLast90Days: number;
  lastShowDaysAgo: number | null;
  retirementPenalty: number;
}): string[] {
  const label = pressScopeLabel(input.scope);
  const reasons: string[] = [];

  if (input.majorPressLast90Days > 0) {
    const noun = input.majorPressLast90Days === 1 ? "outlet" : "outlets";
    if (input.scope === "global") {
      reasons.push(`${input.majorPressLast90Days} major ${noun} on reunion talk in the last 90 days`);
    } else {
      reasons.push(
        `${input.majorPressLast90Days} major ${noun} on ${label} dates in the last 90 days`,
      );
    }
  } else if (input.scope === "global") {
    reasons.push("No reunion-relevant major press recently");
  } else {
    reasons.push(`No ${label}-relevant major press recently`);
  }

  const age = formatLastShowAge(input.lastShowDaysAgo);
  if (age) reasons.push(age);

  if (input.retirementPenalty >= 20) {
    reasons.push("recent retirement or never-again language in press");
  } else if (input.retirementPenalty >= 8) {
    reasons.push("history notes retirement or never-again language");
  }

  return reasons.slice(0, 4);
}

export function computeRegionalPrediction(input: {
  artist: Artist;
  scope: PredictionScope;
  signals: Signal[];
  lastPlayed: LastPlayed | null;
  lastUsShow: LastUsShow;
  now?: Date;
}): RegionalPrediction {
  const now = input.now ?? new Date();
  const scopedSignals = signalsForScope(input.signals, input.scope);
  const showDate = showDateForScope(input.scope, input.lastPlayed, input.lastUsShow);
  const lastShowDaysAgo = Math.round(daysBetween(showDate, now));
  const baseRate = baseRateFromLastShow(input.artist.watchType, lastShowDaysAgo);
  const signalHeat = signalHeatScore(scopedSignals, now);
  const { bonus: corroborationBonus, independentMajorSources } = corroborationPoints(scopedSignals, now);
  const retirementPenalty = retirementPenaltyFor(
    input.artist.watchType,
    scopedSignals,
    input.lastPlayed,
    input.lastUsShow,
    now,
  );
  const majorPressLast90Days = majorPressCountLastDays(scopedSignals, now, 90);

  const raw = baseRate + signalHeat + corroborationBonus - retirementPenalty;
  const score = clampPredictionScore(raw);
  const reasons = buildReasons({
    scope: input.scope,
    watchType: input.artist.watchType,
    majorPressLast90Days,
    lastShowDaysAgo,
    retirementPenalty,
  });

  const inputs: PredictionInputsSummary = {
    watchType: input.artist.watchType,
    scope: input.scope,
    baseRate,
    signalHeat,
    corroborationBonus,
    retirementPenalty,
    lastShowDaysAgo,
    majorPressLast90Days,
    independentMajorSources,
    halfLifeDays: PREDICTION_HALF_LIFE_DAYS,
    signalCountUsed: scopedSignals.length,
  };

  return {
    scope: input.scope,
    score,
    question: predictionQuestion(input.artist.watchType, input.scope),
    why: reasons.join(" · "),
    reasons,
    computedAt: now.toISOString(),
    inputs,
  };
}

export function regionHasUpcomingDates(
  upcoming: { length: number },
  upcomingUs: { length: number },
  scope: "europe" | "us",
): boolean {
  return scope === "us" ? upcomingUs.length > 0 : upcoming.length > 0;
}

/**
 * Reunion acts: one global score shown on both tabs.
 * Active quiet acts: europe and/or us scores; a region with upcoming dates gets none.
 * Fully touring/on-sale active acts: null.
 */
export function computeBandPrediction(input: {
  artist: Artist;
  status: BandStatus;
  signals: Signal[];
  lastPlayed: LastPlayed | null;
  lastUsShow: LastUsShow;
  upcoming: { length: number };
  upcomingUs: { length: number };
  now?: Date;
}): BandPrediction | null {
  const now = input.now ?? new Date();
  const computedAt = now.toISOString();

  if (input.artist.watchType === "reunion") {
    return {
      computedAt,
      global: computeRegionalPrediction({
        artist: input.artist,
        scope: "global",
        signals: input.signals,
        lastPlayed: input.lastPlayed,
        lastUsShow: input.lastUsShow,
        now,
      }),
      europe: null,
      us: null,
    };
  }

  if (input.status === "touring" || input.status === "on_sale") {
    // Board status is EU-derived; still allow a US score when Europe is touring but US is empty,
    // and vice versa when status is quiet with US dates (handled below).
  }

  const europeTouring = regionHasUpcomingDates(input.upcoming, input.upcomingUs, "europe");
  const usTouring = regionHasUpcomingDates(input.upcoming, input.upcomingUs, "us");

  // Active act with dates in both regions: no prediction object.
  if (europeTouring && usTouring) return null;

  // If the act is "touring" only because of EU dates, still allow US prediction when US is empty.
  // If quiet with US dates, allow Europe prediction.
  const europe =
    europeTouring
      ? null
      : computeRegionalPrediction({
          artist: input.artist,
          scope: "europe",
          signals: input.signals,
          lastPlayed: input.lastPlayed,
          lastUsShow: input.lastUsShow,
          now,
        });
  const us =
    usTouring
      ? null
      : computeRegionalPrediction({
          artist: input.artist,
          scope: "us",
          signals: input.signals,
          lastPlayed: input.lastPlayed,
          lastUsShow: input.lastUsShow,
          now,
        });

  if (!europe && !us) return null;

  return {
    computedAt,
    global: null,
    europe,
    us,
  };
}

/** Resolve the prediction shown on a given board tab. Asia has none. */
export function predictionForBoardRegion(
  prediction: BandPrediction | null | undefined,
  region: "europe" | "us",
  watchType: WatchType,
): RegionalPrediction | null {
  if (!prediction) return null;
  if (watchType === "reunion") return prediction.global;
  return region === "us" ? prediction.us : prediction.europe;
}

export function predictionLogEntries(artistId: string, prediction: BandPrediction | null): PredictionLogEntry[] {
  if (!prediction) return [];
  const rows: Array<RegionalPrediction | null> = [prediction.global, prediction.europe, prediction.us];
  return rows
    .filter((row): row is RegionalPrediction => Boolean(row))
    .map((row) => ({
      artistId,
      region: row.scope,
      question: row.question,
      score: row.score,
      computedAt: row.computedAt,
      why: row.why,
      inputs: row.inputs,
    }));
}

export const PREDICTION_METHODOLOGY_BLURB =
  "Our estimate is a fixed board formula (not an LLM and not a poll). Reunion Watch uses one global score. Quiet · Active Watch uses separate Europe/UK and US scores from that region's signals plus global ones; a region that already has upcoming dates gets no score. Each score uses a base rate from the latest show (preferring that region when known), decayed press credibility (45-day half-life), independent major-source corroboration, and retirement or never-again language, then clamps between 3% and 95%. Based on press signals, not an announcement.";

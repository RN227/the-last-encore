export const BASE_SCORES = {
  ticketmaster_with_onsale: 95,
  official_artist_site: 90,
  ticketmaster_no_onsale: 85,
  regional_promoter: 75,
  major_music_press: 70,
  small_blog: 30,
  social_speculation: 15,
} as const;

export type SourceKind = keyof typeof BASE_SCORES;

export type ScoreBreakdown = {
  sourceKind: SourceKind;
  base: number;
  boosts: { label: string; delta: number }[];
  penalties: { label: string; delta: number }[];
  corroboration: number;
  total: number;
};

const TITLE_BOOSTS: { label: string; pattern: RegExp; delta: number }[] = [
  { label: "tickets on sale", pattern: /tickets?\s+on\s+sale|on[- ]sale/i, delta: 8 },
  { label: "announces tour", pattern: /announces?\s+(a\s+)?(tour|dates)|tour\s+announc/i, delta: 10 },
  { label: "european dates", pattern: /european dates|uk dates|uk and ireland|mainland europe/i, delta: 8 },
];

const TITLE_PENALTIES: { label: string; pattern: RegExp; delta: number }[] = [
  { label: "rumour", pattern: /\brumou?rs?\b/i, delta: -12 },
  { label: "might", pattern: /\bmight\b/i, delta: -8 },
  { label: "could", pattern: /\bcould\b/i, delta: -8 },
  { label: "tribute", pattern: /\btribute\b/i, delta: -40 },
  { label: "cover band", pattern: /cover band/i, delta: -40 },
];

const OFFICIAL_HOSTS = [
  "oasisinet.com",
  "markknopfler.com",
  "robertplant.com",
  "davidgilmour.com",
  "rogerwaters.com",
  "metallica.com",
  "ledzeppelin.com",
  "pinkfloyd.com",
  "direstraits.com",
  "ericclapton.com",
];

const PROMOTER_HOSTS = [
  "livenation.",
  "livenation.co",
  "ticketmaster.",
  "axs.com",
  "eventim.",
  "seetickets.",
  "dice.fm",
];

const MAJOR_PRESS = [
  "bbc",
  "nme",
  "rolling stone",
  "billboard",
  "louder",
  "variety",
  "guardian",
  "pitchfork",
  "consequence",
  "pollstar",
  "uncut",
  "kerrang",
  "metal injection",
  "sky news",
  "independent",
  "the times",
  "guitar player",
  "guitar world",
  "far out",
  "ultimate classic rock",
  "worcester news",
  "manchester evening news",
  "gold radio",
  "musicradar",
];

const SOCIAL_HOSTS = ["twitter.com", "x.com", "reddit.com", "facebook.com", "instagram.com", "tiktok.com"];

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function classifySource(input: {
  sourceName?: string | null;
  sourceUrl?: string | null;
  hasOnsale?: boolean;
}): SourceKind {
  const url = (input.sourceUrl ?? "").toLowerCase();
  const name = (input.sourceName ?? "").toLowerCase();
  const haystack = `${url} ${name}`;

  if (haystack.includes("ticketmaster")) {
    return input.hasOnsale ? "ticketmaster_with_onsale" : "ticketmaster_no_onsale";
  }
  if (OFFICIAL_HOSTS.some((host) => haystack.includes(host))) {
    return "official_artist_site";
  }
  if (PROMOTER_HOSTS.some((host) => haystack.includes(host))) {
    return "regional_promoter";
  }
  if (SOCIAL_HOSTS.some((host) => haystack.includes(host)) || /\breddit\b|\btwitter\b|\binstagram\b/.test(name)) {
    return "social_speculation";
  }
  if (MAJOR_PRESS.some((press) => haystack.includes(press))) {
    return "major_music_press";
  }
  return "small_blog";
}

export function isTributeOrCover(title: string): boolean {
  return /\btribute\b|candlelight|orchestra plays|symphonic|\bexperience\b|music of|celebration of|cover band|\bkaraoke\b|made famous by|the music of|brit floyd|australian pink floyd|think floyd|dire straits legacy|dire straits experience|roger waters presents legacy|harry waters band|legacy.?a pink floyd show/i.test(
    title,
  );
}

export function isIrrelevantNoise(title: string, artistName: string): boolean {
  if (isTributeOrCover(title)) return true;
  if (/roger waters/i.test(artistName) && /\blegacy\b/i.test(title) && !/roger waters (tour|concert|dates)/i.test(title)) {
    return true;
  }
  if (/pink floyd/i.test(artistName) && /\blegacy\b/i.test(title)) {
    return true;
  }
  if (/dire straits/i.test(artistName) && /\blegacy\b/i.test(title)) {
    return true;
  }
  return false;
}

export function mentionsArtist(text: string, names: string[]): boolean {
  const haystack = text.toLowerCase();
  return names.some((name) => {
    const needle = name.toLowerCase().trim();
    if (!needle) return false;
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(haystack);
  });
}

export function scoreTitle(title: string, sourceKind: SourceKind): Omit<ScoreBreakdown, "corroboration" | "total"> & {
  subtotal: number;
} {
  const base = BASE_SCORES[sourceKind];
  const boosts = TITLE_BOOSTS.filter((item) => item.pattern.test(title)).map((item) => ({
    label: item.label,
    delta: item.delta,
  }));
  const penalties = TITLE_PENALTIES.filter((item) => item.pattern.test(title)).map((item) => ({
    label: item.label,
    delta: item.delta,
  }));
  const subtotal = clampScore(
    base + boosts.reduce((sum, item) => sum + item.delta, 0) + penalties.reduce((sum, item) => sum + item.delta, 0),
  );
  return { sourceKind, base, boosts, penalties, subtotal };
}

export function corroborationBonus(independentSourceCount: number): number {
  if (independentSourceCount <= 1) return 0;
  return Math.min(18, (independentSourceCount - 1) * 6);
}

export function applyCorroboration(
  breakdown: Omit<ScoreBreakdown, "corroboration" | "total"> & { subtotal?: number },
  independentSourceCount: number,
): ScoreBreakdown {
  const corroboration = corroborationBonus(independentSourceCount);
  const subtotal =
    breakdown.subtotal ??
    breakdown.base +
      breakdown.boosts.reduce((sum, item) => sum + item.delta, 0) +
      breakdown.penalties.reduce((sum, item) => sum + item.delta, 0);
  return {
    sourceKind: breakdown.sourceKind,
    base: breakdown.base,
    boosts: breakdown.boosts,
    penalties: breakdown.penalties,
    corroboration,
    total: clampScore(subtotal + corroboration),
  };
}

export function scoreSignal(input: {
  title: string;
  sourceName?: string | null;
  sourceUrl?: string | null;
  hasOnsale?: boolean;
  independentSourceCount?: number;
}): ScoreBreakdown {
  const sourceKind = classifySource(input);
  const titled = scoreTitle(input.title, sourceKind);
  return applyCorroboration(titled, input.independentSourceCount ?? 1);
}

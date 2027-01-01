import { z } from "zod";
import { BOARD_COUNTRY_CODES, EUROPE_30 } from "./europe";

export const watchTypeSchema = z.enum(["active", "reunion"]);
export const statusSchema = z.enum(["touring", "on_sale", "rumour", "quiet"]);
export const countryCodeSchema = z.enum(EUROPE_30);
export const concertCountryCodeSchema = z.enum(BOARD_COUNTRY_CODES);
export const onboardingStatusSchema = z.enum(["pending_signoff", "live", "archived"]);
export const artworkSourceSchema = z.enum(["ticketmaster", "wikimedia"]);

export const artistSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  aliases: z.array(z.string().min(1)).min(1),
  watchType: watchTypeSchema,
  relatedIds: z.array(z.string().min(1)),
  newsQuery: z.string().min(1),
  officialSite: z.string().url(),
  ticketmasterKeyword: z.string().min(1),
  onboardingStatus: onboardingStatusSchema,
  officialUrls: z.object({
    site: z.string().url(),
    tourPage: z.string().url(),
  }),
  ticketmasterAttractionId: z.string().min(1).nullable(),
  artwork: z.object({
    squareUrl: z.string().url(),
    dominantColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    source: artworkSourceSchema,
    imageCredit: z.string().min(1),
    imageCreditUrl: z.string().url(),
  }),
  tributeBlocklist: z.array(z.string().min(1)),
  sideProjectAllowlist: z.array(z.string().min(1)),
  ownerSignOff: z
    .object({
      signedOffBy: z.string().min(1),
      signedOffAt: z.string().min(1),
      verifiedOfficialPage: z.boolean(),
    })
    .optional(),
});

export const artistsFileSchema = z.object({
  artists: z.array(artistSchema).length(11),
});

export const citationSchema = z.object({
  sourceName: z.string().min(1),
  sourceUrl: z.string().url(),
  publishedAt: z.string().nullable(),
});

export const scoreBreakdownSchema = z.object({
  sourceKind: z.enum([
    "ticketmaster_with_onsale",
    "official_artist_site",
    "ticketmaster_no_onsale",
    "regional_promoter",
    "major_music_press",
    "small_blog",
    "social_speculation",
  ]),
  base: z.number().int().min(0).max(100),
  boosts: z.array(z.object({ label: z.string(), delta: z.number() })),
  penalties: z.array(z.object({ label: z.string(), delta: z.number() })),
  corroboration: z.number(),
  total: z.number().int().min(0).max(100),
});

export const signalSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  sourceName: z.string().min(1),
  sourceUrl: z.string().url(),
  publishedAt: z.string().nullable(),
  credibility: z.number().int().min(0).max(100),
  breakdown: scoreBreakdownSchema,
});

export const concertSchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  venue: z.string().min(1),
  city: z.string().min(1),
  countryCode: concertCountryCodeSchema,
  ticketUrl: z.string().url().nullable(),
  sourceName: z.string().min(1),
  sourceUrl: z.string().url(),
  onSaleAt: z.string().nullable(),
  soldOut: z.boolean(),
  onSale: z.boolean().optional(),
  tourName: z.string().min(1).optional(),
});

export const lastPlayedSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  venue: z.string().min(1),
  city: z.string().min(1),
  country: z.string().min(1),
  countryCode: countryCodeSchema,
  sourceName: z.string().min(1),
  sourceUrl: z.string().url(),
  note: z.string().min(1),
});

export const lastUsShowSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  venue: z.string().min(1),
  city: z.string().min(1),
  country: z.string().min(1),
  countryCode: z.literal("US"),
  sourceName: z.string().min(1),
  sourceUrl: z.string().url(),
  note: z.string().min(1),
});

export const predictionScopeSchema = z.enum(["europe", "us", "global"]);

export const predictionInputsSchema = z.object({
  watchType: watchTypeSchema,
  scope: predictionScopeSchema,
  baseRate: z.number(),
  signalHeat: z.number(),
  corroborationBonus: z.number(),
  retirementPenalty: z.number(),
  lastShowDaysAgo: z.number().nullable(),
  majorPressLast90Days: z.number().int().min(0),
  independentMajorSources: z.number().int().min(0),
  halfLifeDays: z.number().positive(),
  signalCountUsed: z.number().int().min(0),
});

export const regionalPredictionSchema = z.object({
  scope: predictionScopeSchema,
  score: z.number().int().min(0).max(100),
  question: z.string().min(1),
  why: z.string().min(1),
  reasons: z.array(z.string().min(1)).min(1).max(5),
  computedAt: z.string().min(1),
  inputs: predictionInputsSchema,
});

export const bandPredictionSchema = z.object({
  computedAt: z.string().min(1),
  global: regionalPredictionSchema.nullable(),
  europe: regionalPredictionSchema.nullable(),
  us: regionalPredictionSchema.nullable(),
});

export const bandRecordSchema = z.object({
  artistId: z.string().min(1),
  status: statusSchema,
  verdict: z.string().min(1),
  credibility: z.number().int().min(0).max(100).nullable(),
  citations: z.array(citationSchema),
  upcoming: z.array(concertSchema),
  upcomingUs: z.array(concertSchema),
  lastPlayed: lastPlayedSchema.nullable(),
  lastUsShow: lastUsShowSchema,
  signals: z.array(signalSchema),
  nextOnSaleAt: z.string().nullable(),
  prediction: bandPredictionSchema.nullable().optional(),
});

export const bandsFileSchema = z.object({
  scannedAt: z.string().min(1),
  ticketmasterUsed: z.boolean(),
  bands: z.array(bandRecordSchema).length(11),
});

export type Artist = z.infer<typeof artistSchema>;
export type WatchType = z.infer<typeof watchTypeSchema>;
export type BandStatus = z.infer<typeof statusSchema>;
export type Citation = z.infer<typeof citationSchema>;
export type Signal = z.infer<typeof signalSchema>;
export type Concert = z.infer<typeof concertSchema>;
export type LastPlayed = z.infer<typeof lastPlayedSchema>;
export type LastUsShow = z.infer<typeof lastUsShowSchema>;
export type BandRecord = z.infer<typeof bandRecordSchema>;
export type BandsFile = z.infer<typeof bandsFileSchema>;
export type OnboardingStatus = z.infer<typeof onboardingStatusSchema>;
export type RegionalPrediction = z.infer<typeof regionalPredictionSchema>;
export type BandPrediction = z.infer<typeof bandPredictionSchema>;
export type PredictionInputs = z.infer<typeof predictionInputsSchema>;
export type PredictionScope = z.infer<typeof predictionScopeSchema>;

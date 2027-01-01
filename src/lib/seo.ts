import type { Metadata } from "next";
import { RUMOUR_THRESHOLD } from "./authenticity";
import { visibleArtists } from "./artists";
import {
  formatDisplayDate,
  getBandRecord,
  loadBoard,
  statusForRegion,
  verifiedTourName,
} from "./board";
import { sameAsForArtist } from "./entities";
import { EUROPE_COUNTRY_NAME, type EuropeCountryCode } from "./europe";
import type { Artist, BandRecord, Concert, Signal } from "./schema";
import { sortSignalsForLog } from "./signal-log";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL, bandUrl } from "./site";

export type FaqItem = {
  question: string;
  answer: string;
};

export const AI_AND_SEARCH_BOTS = [
  "Googlebot",
  "Bingbot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "anthropic-ai",
] as const;

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function scanLastModified(): Date {
  return new Date(loadBoard().scannedAt);
}

function countryName(code: string): string {
  if (code === "US") return "United States";
  return EUROPE_COUNTRY_NAME[code as EuropeCountryCode] ?? code;
}

function dateNoun(count: number): string {
  return count === 1 ? "date" : "dates";
}

function verifiedDates2027(record: BandRecord): { europe: Concert[]; us: Concert[] } {
  return {
    europe: record.upcoming.filter((concert) => concert.date.startsWith("2027-")),
    us: record.upcomingUs.filter((concert) => concert.date.startsWith("2027-")),
  };
}

export function isOnTourIn2027(record: BandRecord): boolean {
  const dates = verifiedDates2027(record);
  return dates.europe.length > 0 || dates.us.length > 0;
}

function tourNameForMetadata(artist: Artist, record: BandRecord): string | null {
  const europeStatus = statusForRegion(artist, record, "europe");
  const usStatus = statusForRegion(artist, record, "us");
  return (
    verifiedTourName(artist.id, europeStatus, "europe") ??
    verifiedTourName(artist.id, usStatus, "us")
  );
}

function lastShowPhrase(
  label: string,
  show: { date: string; venue: string; city: string } | null,
): string {
  if (!show) return `No verified ${label} appearance is on file.`;
  return `Last ${label}: ${formatDisplayDate(show.date)}, ${show.venue}, ${show.city}.`;
}

function signalNote(record: BandRecord): string {
  const top = [...record.signals].sort((a, b) => b.credibility - a.credibility)[0];
  if (!top) return "No Signal log entries are on file.";
  return `Signal log: ${top.title} (${top.credibility}/100).`;
}

export function bandPageTitle(artist: Artist, record: BandRecord): string {
  if (isOnTourIn2027(record)) {
    return `${artist.name} 2027 Tour Dates (EU, UK & US) · ${SITE_NAME}`;
  }
  if (artist.watchType === "reunion") {
    return `${artist.name} 2027 Tour & Reunion Status · ${SITE_NAME}`;
  }
  return `${artist.name} 2027 Tour Status · ${SITE_NAME}`;
}

export function bandPageDescription(artist: Artist, record: BandRecord): string {
  if (isOnTourIn2027(record)) {
    const dates = verifiedDates2027(record);
    const tourName = tourNameForMetadata(artist, record);
    const tourBit = tourName ? ` ${tourName}.` : "";
    return `Verified 2027 dates for ${artist.name}: ${dates.europe.length} in the EU + UK and ${dates.us.length} in the US.${tourBit} Cited from Ticketmaster listings and official pages where available.`;
  }

  const lastBits = `${lastShowPhrase("EU", record.lastPlayed)} ${lastShowPhrase("US", record.lastUsShow)}`;
  if (artist.watchType === "reunion") {
    return `${artist.name} has no verified 2027 dates in the EU, UK, or US. ${lastBits} Reunion Watch. ${signalNote(record)}`;
  }
  return `${artist.name} has no verified 2027 dates in the EU, UK, or US. ${lastBits} ${signalNote(record)}`;
}

export function bandPageMetadata(artist: Artist, record: BandRecord): Metadata {
  const title = bandPageTitle(artist, record);
  const description = bandPageDescription(artist, record);
  const url = `/band/${artist.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
    },
    twitter: {
      title,
      description,
    },
  };
}

function formatLastShowAnswer(
  artistName: string,
  regionLabel: string,
  show: { date: string; venue: string; city: string } | null,
): string {
  if (!show) {
    return `No verified ${regionLabel} appearance is on file for ${artistName}.`;
  }
  return `${artistName} last played live in ${regionLabel} on ${formatDisplayDate(show.date)} at ${show.venue}, ${show.city}.`;
}

function touringAnswer(artist: Artist, record: BandRecord): string {
  const dates = verifiedDates2027(record);
  if (dates.europe.length === 0 && dates.us.length === 0) {
    return `No verified 2027 dates are announced for ${artist.name} in the EU, UK, or US.`;
  }
  if (dates.europe.length > 0 && dates.us.length > 0) {
    return `Yes. ${artist.name} has verified 2027 dates: ${dates.europe.length} in the EU + UK and ${dates.us.length} in the US.`;
  }
  if (dates.europe.length > 0) {
    return `Yes. ${artist.name} has ${dates.europe.length} verified 2027 ${dateNoun(dates.europe.length)} in the EU + UK and no verified 2027 US dates.`;
  }
  return `Yes. ${artist.name} has ${dates.us.length} verified 2027 ${dateNoun(dates.us.length)} in the US and no verified 2027 EU + UK dates.`;
}

function rumourAnswer(artist: Artist, record: BandRecord): string {
  if (record.signals.length === 0) {
    return `No corroborated tour or reunion signals are on file for ${artist.name}. Acts move to Rumour Heating Up only once corroborated signals reach ${RUMOUR_THRESHOLD}/100.`;
  }

  const ranked = [...record.signals].sort((a, b) => b.credibility - a.credibility);
  const top = ranked[0];
  const note = /[.!?]$/.test(top.title) ? top.title : `${top.title}.`;
  if (record.status === "rumour") {
    return `Yes. Corroborated major-press signals reached the ${RUMOUR_THRESHOLD}/100 threshold. Latest cited note: ${note}`;
  }
  if (top.credibility >= RUMOUR_THRESHOLD) {
    return `No Rumour Heating Up status. The highest Signal log entry is ${top.credibility}/100: ${note} The board requires corroborated major-press signals at ${RUMOUR_THRESHOLD}/100 before Rumour Heating Up.`;
  }
  return `No. The Signal log has ${record.signals.length} ${record.signals.length === 1 ? "entry" : "entries"} for ${artist.name}, and none reach the ${RUMOUR_THRESHOLD}/100 corroborated major-press threshold. Latest cited note: ${note}`;
}

export function bandFaqItems(artist: Artist, record: BandRecord): FaqItem[] {
  const items: FaqItem[] = [
    {
      question: `Is ${artist.name} touring in 2027?`,
      answer: touringAnswer(artist, record),
    },
    {
      question: `When did ${artist.name} last play live in Europe and the US?`,
      answer: `${formatLastShowAnswer(artist.name, "Europe", record.lastPlayed)} ${formatLastShowAnswer(artist.name, "the US", record.lastUsShow)}`,
    },
    {
      question: `Are there any credible ${artist.name} tour or reunion rumours?`,
      answer: rumourAnswer(artist, record),
    },
  ];

  const prediction = record.prediction;
  if (prediction) {
    const scopes = [prediction.global, prediction.europe, prediction.us].filter(Boolean);
    if (scopes.length > 0) {
      const lines = scopes
        .map((row) => `${row!.scope}: ${row!.score}% — ${row!.question}. Why: ${row!.why}.`)
        .join(" ");
      items.push({
        question: `What does the comeback chance for ${artist.name} mean?`,
        answer: `It is The Last Encore's fixed estimate from press signals (not an LLM, poll, or betting line). Reunion Watch uses one global score; Quiet · Active Watch uses separate Europe/UK and US scores from that region's signals plus global ones, and skips a region that already has upcoming dates. Each score uses last-show base rate, 45-day half-life signal decay, corroboration, and retirement or never-again language, clamped 3–95%. On this scan: ${lines}`,
      });
    }
  }

  return items;
}

function verifiedDateModified(): string {
  return loadBoard().scannedAt;
}

function musicGroupNode(artist: Artist, description?: string) {
  return {
    "@type": "MusicGroup",
    "@id": `${bandUrl(artist.slug)}#musicgroup`,
    name: artist.name,
    url: bandUrl(artist.slug),
    sameAs: sameAsForArtist(artist.id),
    ...(artist.artwork.squareUrl ? { image: artist.artwork.squareUrl } : {}),
    ...(description ? { description } : {}),
  };
}

function musicEventNode(artist: Artist, concert: Concert) {
  const ticketUrl = concert.ticketUrl ?? artist.officialUrls.tourPage;
  return {
    "@type": "MusicEvent",
    name: `${artist.name} at ${concert.venue}, ${concert.city}`,
    startDate: concert.date,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: concert.venue,
      address: {
        "@type": "PostalAddress",
        addressLocality: concert.city,
        addressCountry: countryName(concert.countryCode),
      },
    },
    performer: {
      "@type": "MusicGroup",
      name: artist.name,
      url: bandUrl(artist.slug),
    },
    offers: {
      "@type": "Offer",
      url: ticketUrl,
      availability: concert.soldOut ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
    },
  };
}

export function homepageJsonLd() {
  const artists = visibleArtists();
  const dateModified = verifiedDateModified();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        dateModified,
      },
      {
        "@type": "ItemList",
        name: `${SITE_NAME} tracked acts`,
        dateModified,
        itemListElement: artists.map((artist, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: musicGroupNode(artist),
        })),
      },
    ],
  };
}

export function bandPageJsonLd(artist: Artist, record: BandRecord) {
  const description = bandPageDescription(artist, record);
  const pageUrl = bandUrl(artist.slug);
  const dateModified = verifiedDateModified();
  const events = [...record.upcoming, ...record.upcomingUs]
    .filter((concert) => concert.date.startsWith("2027-"))
    .map((concert) => musicEventNode(artist, concert));
  const faq = bandFaqItems(artist, record);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": pageUrl,
        url: pageUrl,
        name: bandPageTitle(artist, record),
        description,
        dateModified,
        mainEntity: { "@id": `${pageUrl}#musicgroup` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: artist.name,
            item: pageUrl,
          },
        ],
      },
      musicGroupNode(artist, description),
      ...events,
      {
        "@type": "FAQPage",
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };
}

function bandStatusLine(artist: Artist, record: BandRecord): string {
  const dates = verifiedDates2027(record);
  if (dates.europe.length === 0 && dates.us.length === 0) {
    return `Quiet. No verified 2027 dates in the EU, UK, or US.`;
  }
  const europeBit =
    dates.europe.length === 0
      ? "No verified EU + UK dates"
      : `${dates.europe.length} verified EU + UK ${dateNoun(dates.europe.length)}`;
  const usBit =
    dates.us.length === 0
      ? dates.europe.length === 0
        ? "No verified US dates"
        : "no verified US dates"
      : `${dates.us.length} verified US ${dateNoun(dates.us.length)}`;
  return `On tour. ${europeBit} and ${usBit} in 2027.`;
}

/** Honest methodology blurb for llms.txt / llms-full.txt (keep in sync with README). */
export const BOARD_SOURCES_BLURB =
  "Verified dates come from Ticketmaster for acts with a Ticketmaster listing and from official artist pages for select acts. Google News feeds reunion and tour signals; Setlist.fm backs last-played history. Rumour Heating Up requires corroborated major-press signals at 70/100 or higher. Tribute acts are excluded. The site is 100% free, with no accounts, ads, or paywall.";

export function buildLlmsTxt(): string {
  const artists = visibleArtists();
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_TAGLINE}`,
    "",
    SITE_DESCRIPTION,
    "",
    BOARD_SOURCES_BLURB,
    "",
    "## Bands",
    "",
  ];

  for (const artist of artists) {
    const record = getBandRecord(artist.id);
    if (!record) continue;
    lines.push(`- [${artist.name}](${bandUrl(artist.slug)}): ${bandStatusLine(artist, record)}`);
  }

  lines.push("", "## Optional", "", `- [Full board dump](${SITE_URL}/llms-full.txt): Current EU + UK and US status, verified dates, last shows, and Signal log entries.`, "");
  return lines.join("\n");
}

function formatConcertLine(concert: Concert): string {
  const ticket = concert.ticketUrl ?? "no ticket URL on file";
  const availability = concert.soldOut ? "sold out" : concert.onSale || concert.onSaleAt ? "on sale" : "verified";
  return `- ${concert.date} · ${concert.venue}, ${concert.city} (${concert.countryCode}) · ${availability} · ${ticket}`;
}

function formatSignalLine(signal: Signal): string {
  const published = signal.publishedAt ? ` · ${signal.publishedAt.slice(0, 10)}` : "";
  return `- ${signal.credibility}/100 · ${signal.title} · ${signal.sourceName}${published} · ${signal.sourceUrl}`;
}

function formatShowDump(
  label: string,
  show: { date: string; venue: string; city: string; country: string; sourceName: string; sourceUrl: string } | null,
): string[] {
  if (!show) return [`${label}: no verified appearance on file.`];
  return [
    `${label}: ${show.date} · ${show.venue}, ${show.city}, ${show.country}`,
    `Source: ${show.sourceName} · ${show.sourceUrl}`,
  ];
}

export function buildLlmsFullTxt(): string {
  const board = loadBoard();
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_TAGLINE}`,
    "",
    `Scan: ${board.scannedAt}`,
    `Canonical site: ${SITE_URL}`,
    "",
    BOARD_SOURCES_BLURB,
    "",
  ];

  for (const artist of visibleArtists()) {
    const record = getBandRecord(artist.id);
    if (!record) continue;
    const dates = verifiedDates2027(record);
    lines.push(`## ${artist.name}`);
    lines.push("");
    lines.push(`Canonical: ${bandUrl(artist.slug)}`);
    lines.push(`Watch: ${artist.watchType === "reunion" ? "Reunion Watch" : "Active Watch"}`);
    lines.push(`2027 status: ${bandStatusLine(artist, record)}`);
    lines.push("");
    lines.push("### EU + UK dates");
    lines.push("");
    if (dates.europe.length === 0) {
      lines.push("No verified EU + UK dates announced.");
    } else {
      lines.push(...dates.europe.map(formatConcertLine));
    }
    lines.push("");
    lines.push("### US dates");
    lines.push("");
    if (dates.us.length === 0) {
      lines.push("No verified US dates announced.");
    } else {
      lines.push(...dates.us.map(formatConcertLine));
    }
    lines.push("");
    lines.push("### Last shows");
    lines.push("");
    lines.push(...formatShowDump("Last EU", record.lastPlayed));
    lines.push(...formatShowDump("Last US", record.lastUsShow));
    lines.push("");
    lines.push("### Signal log");
    lines.push("");
    if (record.signals.length === 0) {
      lines.push("No Signal log entries on file.");
    } else {
      lines.push(...sortSignalsForLog(record.signals).map(formatSignalLine));
    }
    lines.push("");
  }

  return lines.join("\n");
}

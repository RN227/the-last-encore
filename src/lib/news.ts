import { isTributeListing } from "./authenticity";
import { mentionsArtist, isIrrelevantNoise } from "./credibility";
import type { Artist } from "./schema";

export type RawNewsItem = {
  title: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string | null;
};

function decodeXml(value: string): string {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&apos;", "'");
}

function tag(block: string, name: string): string | null {
  const match = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  if (!match) return null;
  return decodeXml(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim());
}

export function parseGoogleNewsRss(xml: string): RawNewsItem[] {
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)];
  return items
    .map((match) => {
      const block = match[1];
      const title = tag(block, "title");
      const link = tag(block, "link");
      const sourceName = tag(block, "source") ?? "Google News";
      const pubDate = tag(block, "pubDate");
      if (!title || !link) return null;
      const publishedAt = pubDate ? new Date(pubDate).toISOString() : null;
      return {
        title: title.replace(/\s+-\s+[^-]+$/, "").trim() || title,
        sourceName,
        sourceUrl: link,
        publishedAt: publishedAt && !Number.isNaN(Date.parse(publishedAt)) ? publishedAt : null,
      };
    })
    .filter((item): item is RawNewsItem => Boolean(item));
}

export function googleNewsUrl(query: string): string {
  const params = new URLSearchParams({
    q: query,
    hl: "en-GB",
    gl: "GB",
    ceid: "GB:en",
  });
  return `https://news.google.com/rss/search?${params.toString()}`;
}

const CURRENT_TOUR_SIGNAL =
  /\b(tour dates|tickets?|european dates|uk tour|on sale|sold[- ]out|announces?.{0,48}tour|adds?.{0,24}dates?|tour returns|north american tour|south american tour)\b/i;
const REUNION_SIGNAL = /\b(reunion|reunite|reform|re-form)\b/i;
const NOISE_SIGNAL =
  /\b(farmhouse|diapositive|goes on sale|for sale|photo by|in pictures|licensable picture|pig sty|guitar hero|soundtrack|celine dion|knocked loose|turnstile|ed sheeran|macklemore|dies at|obituar|did he once|empty pmac|start time, setlist|around metallica shows)\b/i;
const HISTORICAL_REUNION =
  /\b(in 19\d{2}|in 20[0-1]\d|live aid|knebworth|memories of|today in rock|rarely played|refused to (play|perform)|jamming|backing guitar)\b/i;

export function filterNewsForArtist(items: RawNewsItem[], artist: Artist): RawNewsItem[] {
  const names = [artist.name, ...artist.aliases];
  return items.filter((item) => {
    if (!mentionsArtist(item.title, names)) return false;
    if (isIrrelevantNoise(item.title, artist.name)) return false;
    if (isTributeListing(item.title, artist)) return false;
    if (NOISE_SIGNAL.test(item.title)) return false;
    if (
      artist.id === "roger-waters" &&
      /\b(harry|son|legacy|sanctioned|pink floyd tour|massive pink floyd|g\.e\. smith|suffolk)\b/i.test(item.title)
    ) {
      return false;
    }
    if (artist.watchType === "reunion") {
      if (!REUNION_SIGNAL.test(item.title)) return false;
      if (HISTORICAL_REUNION.test(item.title)) return false;
      return true;
    }
    if (/\b2026\b/.test(item.title) && !/\b2027\b/.test(item.title)) return false;
    if (/\b2019\b/.test(item.title)) return false;
    return CURRENT_TOUR_SIGNAL.test(item.title);
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchArtistNews(artist: Artist, fetchImpl: typeof fetch = fetch): Promise<RawNewsItem[]> {
  let lastStatus = 0;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetchImpl(googleNewsUrl(artist.newsQuery), {
      headers: { "User-Agent": "Mozilla/5.0 EncoreBoard/1.0 (portfolio radar)" },
    });
    lastStatus = response.status;
    if (response.ok) {
      const xml = await response.text();
      return filterNewsForArtist(parseGoogleNewsRss(xml), artist);
    }
    if (response.status !== 429 && response.status < 500) break;
    await sleep(1500 * 2 ** attempt);
  }
  throw new Error(`Google News RSS failed for ${artist.id}: ${lastStatus}`);
}

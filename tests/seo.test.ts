import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";
import { GET as getLlmsFullTxt } from "../src/app/llms-full.txt/route";
import { GET as getLlmsTxt } from "../src/app/llms.txt/route";
import { getArtistById, visibleArtists } from "../src/lib/artists";
import { getBandRecord, loadBoard } from "../src/lib/board";
import {
  AI_AND_SEARCH_BOTS,
  bandFaqItems,
  bandPageDescription,
  bandPageJsonLd,
  bandPageMetadata,
  bandPageTitle,
  buildLlmsFullTxt,
  buildLlmsTxt,
  homepageJsonLd,
  serializeJsonLd,
} from "../src/lib/seo";
import { SITE_URL, bandUrl } from "../src/lib/site";

const FORBIDDEN_COUNT = new RegExp(["11", "acts"].join(" ") + "|" + ["eleven", "acts"].join(" "), "i");

function walkFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    return statSync(full).isDirectory() ? walkFiles(full) : [full];
  });
}

describe("SEO and AEO package", () => {
  it("allows search and AI bots and points robots at the canonical sitemap", () => {
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    const agents = rules.map((rule) => rule.userAgent);
    expect(agents).toContain("*");
    for (const bot of AI_AND_SEARCH_BOTS) {
      expect(agents).toContain(bot);
    }
    expect(rules.every((rule) => rule.allow === "/")).toBe(true);
    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });

  it("lists the homepage and every public band page with the latest scan timestamp", () => {
    const entries = sitemap();
    const lastModified = new Date(loadBoard().scannedAt).toISOString();
    expect(entries[0]).toMatchObject({ url: SITE_URL });
    expect(new Date(entries[0].lastModified as Date).toISOString()).toBe(lastModified);
    expect(entries.map((entry) => entry.url)).toEqual([
      SITE_URL,
      ...visibleArtists().map((artist) => bandUrl(artist.slug)),
    ]);
    for (const entry of entries) {
      expect(new Date(entry.lastModified as Date).toISOString()).toBe(lastModified);
    }
  });

  it("serves llmstxt.org discovery files as UTF-8 plain text", async () => {
    const llms = await getLlmsTxt();
    const full = await getLlmsFullTxt();
    expect(llms.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(full.headers.get("content-type")).toBe("text/plain; charset=utf-8");

    const llmsBody = await llms.text();
    const fullBody = await full.text();
    expect(llmsBody).toBe(buildLlmsTxt());
    expect(fullBody).toBe(buildLlmsFullTxt());
    expect(llmsBody.startsWith("# The Last Encore\n")).toBe(true);
    expect(llmsBody).toContain("Ticketmaster Discovery API");
    expect(llmsBody).toContain("official artist pages");
    expect(llmsBody).toContain("Google News RSS");
    expect(llmsBody).toContain("Setlist.fm");
    expect(llmsBody).toContain("70/100");
    expect(llmsBody).toContain("Tribute acts are excluded");
    expect(llmsBody).toContain("100% free");
    expect(llmsBody).toContain(`${SITE_URL}/llms-full.txt`);
    for (const artist of visibleArtists()) {
      expect(llmsBody).toContain(bandUrl(artist.slug));
      expect(fullBody).toContain(`## ${artist.name}`);
      expect(fullBody).toContain(bandUrl(artist.slug));
    }
    expect(fullBody).toContain("Celtic Park");
    expect(fullBody).toContain("Rose Bowl");
    expect(fullBody).toContain("Wembley Stadium");
    expect(fullBody).toContain("Signal log");
  });

  it("builds query-matched band titles and descriptions from live data", () => {
    const oasis = getArtistById("oasis")!;
    const oasisRecord = getBandRecord("oasis")!;
    const guns = getArtistById("guns-n-roses")!;
    const gunsRecord = getBandRecord("guns-n-roses")!;
    const floyd = getArtistById("pink-floyd")!;
    const floydRecord = getBandRecord("pink-floyd")!;

    expect(bandPageTitle(oasis, oasisRecord)).toBe("Oasis 2027 Tour Dates (EU, UK & US) · The Last Encore");
    expect(bandPageDescription(oasis, oasisRecord)).toContain("36 in the EU + UK and 6 in the US");
    expect(bandPageDescription(oasis, oasisRecord)).toContain("Live '27");
    expect(bandPageMetadata(oasis, oasisRecord).title).toBe(bandPageTitle(oasis, oasisRecord));

    expect(bandPageTitle(guns, gunsRecord)).toBe("Guns N' Roses 2027 Tour Status · The Last Encore");
    expect(bandPageDescription(guns, gunsRecord)).toContain("Accor Arena");
    expect(bandPageDescription(guns, gunsRecord)).toContain("Hollywood Bowl");
    expect(bandPageDescription(guns, gunsRecord)).toContain("Signal log:");

    expect(bandPageTitle(floyd, floydRecord)).toBe("Pink Floyd 2027 Tour & Reunion Status · The Last Encore");
    expect(bandPageDescription(floyd, floydRecord)).toContain("Hyde Park (Live 8)");
    expect(bandPageDescription(floyd, floydRecord)).toContain("Giants Stadium");
    expect(bandPageDescription(floyd, floydRecord)).toContain("Reunion Watch");
  });

  it("emits homepage and band JSON-LD for MusicGroup, MusicEvent, and FAQPage", () => {
    const home = homepageJsonLd();
    const homeGraph = home["@graph"] as Array<Record<string, unknown>>;
    expect(homeGraph[0]).toMatchObject({
      "@type": "WebSite",
      name: "The Last Encore",
      url: SITE_URL,
      dateModified: loadBoard().scannedAt,
    });
    expect(homeGraph[1]).toMatchObject({
      "@type": "ItemList",
      dateModified: loadBoard().scannedAt,
    });
    const itemList = homeGraph[1] as { "@type": string; itemListElement: Array<{ item: { name: string; url: string } }> };
    expect(itemList["@type"]).toBe("ItemList");
    expect(itemList.itemListElement.map((entry) => entry.item.url)).toEqual(
      visibleArtists().map((artist) => bandUrl(artist.slug)),
    );

    const oasis = getArtistById("oasis")!;
    const oasisRecord = getBandRecord("oasis")!;
    const oasisLd = bandPageJsonLd(oasis, oasisRecord);
    const oasisGraph = oasisLd["@graph"] as Array<Record<string, unknown>>;
    const oasisGroup = oasisGraph.find((node) => node["@type"] === "MusicGroup") as Record<string, unknown>;
    expect(oasisGroup).toMatchObject({
      "@type": "MusicGroup",
      name: "Oasis",
      url: bandUrl("oasis"),
      image: oasis.artwork.squareUrl,
    });
    const events = oasisGraph.filter((node) => node["@type"] === "MusicEvent");
    expect(events).toHaveLength(oasisRecord.upcoming.length + oasisRecord.upcomingUs.length);
    expect(events[0]).toMatchObject({
      startDate: oasisRecord.upcoming[0].date,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    });
    expect(events[0].location).toMatchObject({
      "@type": "Place",
      name: oasisRecord.upcoming[0].venue,
    });
    expect(events[0].offers).toMatchObject({
      "@type": "Offer",
      url: oasisRecord.upcoming[0].ticketUrl,
      availability: "https://schema.org/SoldOut",
    });

    const faqItems = bandFaqItems(oasis, oasisRecord);
    const faqPage = oasisGraph.find((node) => node["@type"] === "FAQPage") as {
      mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }>;
    };
    expect(faqPage.mainEntity.map((item) => item.name)).toEqual(faqItems.map((item) => item.question));
    expect(faqPage.mainEntity.map((item) => item.acceptedAnswer.text)).toEqual(faqItems.map((item) => item.answer));
    expect(faqItems[0].question).toBe("Is Oasis touring in 2027?");
    expect(faqItems[0].answer).toContain("36 in the EU + UK and 6 in the US");
    expect(faqItems[1].answer).toContain("Wembley Stadium");
    expect(faqItems[1].answer).toContain("Rose Bowl");

    const floyd = getArtistById("pink-floyd")!;
    const floydRecord = getBandRecord("pink-floyd")!;
    const floydEvents = (bandPageJsonLd(floyd, floydRecord)["@graph"] as Array<Record<string, unknown>>).filter(
      (node) => node["@type"] === "MusicEvent",
    );
    expect(floydEvents).toHaveLength(0);
    expect(bandFaqItems(floyd, floydRecord)[0].answer).toContain("No verified 2027 dates");
  });

  it("serializes JSON-LD without raw script-breaking characters", () => {
    expect(serializeJsonLd({ text: "</script><b>" })).toBe('{"text":"\\u003c/script>\\u003cb>"}');
  });

  it("capitalizes every llms.txt status sentence", () => {
    const llmsBody = buildLlmsTxt();
    expect(llmsBody).toContain("On tour. No verified EU + UK dates and 23 verified US dates in 2027.");
    expect(llmsBody).toContain("On tour. 14 verified EU + UK dates and no verified US dates in 2027.");
    expect(llmsBody).not.toMatch(/On tour\. no /);
    for (const line of llmsBody.split("\n")) {
      const status = line.split("): ")[1];
      if (!status) continue;
      expect(status[0]).toBe(status[0]?.toUpperCase());
    }
  });

  it("keeps roster-count copy out of metadata, llms files, JSON-LD, and source", () => {
    const generated = [
      buildLlmsTxt(),
      buildLlmsFullTxt(),
      JSON.stringify(homepageJsonLd()),
      ...visibleArtists().flatMap((artist) => {
        const record = getBandRecord(artist.id)!;
        return [
          bandPageTitle(artist, record),
          bandPageDescription(artist, record),
          JSON.stringify(bandPageJsonLd(artist, record)),
          ...bandFaqItems(artist, record).flatMap((item) => [item.question, item.answer]),
        ];
      }),
    ];
    for (const text of generated) {
      expect(text).not.toMatch(FORBIDDEN_COUNT);
    }

    const roots = ["src", "README.md"].map((entry) => path.join(process.cwd(), entry));
    const files = roots.flatMap((entry) => (statSync(entry).isDirectory() ? walkFiles(entry) : [entry]));
    for (const file of files) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(FORBIDDEN_COUNT);
    }
  });
});

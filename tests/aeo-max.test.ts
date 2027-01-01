import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getArtistById, visibleArtists } from "../src/lib/artists";
import { getBandRecord, loadBoard } from "../src/lib/board";
import { ENTITY_LINKS, sameAsForArtist } from "../src/lib/entities";
import { INDEXNOW_HOST, INDEXNOW_KEY, indexNowKeyLocation } from "../src/lib/indexnow";
import { bandPageJsonLd, homepageJsonLd } from "../src/lib/seo";
import { SITE_URL, bandUrl } from "../src/lib/site";

describe("AEO max upgrades", () => {
  it("publishes a 32-character IndexNow key file and dry-run payload", () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/);
    const keyPath = path.join(process.cwd(), "public", `${INDEXNOW_KEY}.txt`);
    expect(readFileSync(keyPath, "utf8")).toBe(`${INDEXNOW_KEY}\n`);
    expect(indexNowKeyLocation()).toBe(`https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`);

    const output = execFileSync("node", ["scripts/ping-indexnow.mjs", "--dry-run"], {
      encoding: "utf8",
    });
    const payload = JSON.parse(output) as {
      host: string;
      key: string;
      keyLocation: string;
      urlList: string[];
    };
    expect(payload).toEqual({
      host: "thelastencore.com",
      key: INDEXNOW_KEY,
      keyLocation: `https://thelastencore.com/${INDEXNOW_KEY}.txt`,
      urlList: ["https://thelastencore.com/", ...visibleArtists().map((artist) => bandUrl(artist.slug))],
    });
  });

  it("adds verified sameAs links for every roster act", () => {
    for (const artist of visibleArtists()) {
      const links = ENTITY_LINKS[artist.id];
      expect(links.official).toBe(artist.officialUrls.site);
      expect(links.wikipedia.startsWith("https://en.wikipedia.org/wiki/")).toBe(true);
      expect(links.wikidata).toMatch(/^https:\/\/www\.wikidata\.org\/wiki\/Q\d+$/);
      expect(sameAsForArtist(artist.id)).toEqual([links.official, links.wikipedia, links.wikidata]);

      const record = getBandRecord(artist.id)!;
      const group = (bandPageJsonLd(artist, record)["@graph"] as Array<Record<string, unknown>>).find(
        (node) => node["@type"] === "MusicGroup" && node.url === bandUrl(artist.slug),
      );
      expect(group?.sameAs).toEqual(sameAsForArtist(artist.id));
    }

    const homeList = (homepageJsonLd()["@graph"] as Array<Record<string, unknown>>)[1] as {
      itemListElement: Array<{ item: { name: string; sameAs: string[] } }>;
    };
    expect(homeList.itemListElement[0].item.sameAs).toEqual(sameAsForArtist("oasis"));
  });

  it("adds BreadcrumbList and dateModified to band and homepage JSON-LD", () => {
    const scannedAt = loadBoard().scannedAt;
    const oasis = getArtistById("oasis")!;
    const graph = bandPageJsonLd(oasis, getBandRecord("oasis")!)["@graph"] as Array<Record<string, unknown>>;
    const page = graph.find((node) => node["@type"] === "WebPage");
    const crumbs = graph.find((node) => node["@type"] === "BreadcrumbList") as {
      itemListElement: Array<{ position: number; name: string; item: string }>;
    };

    expect(page).toMatchObject({
      url: bandUrl("oasis"),
      dateModified: scannedAt,
    });
    expect(crumbs.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Oasis", item: bandUrl("oasis") },
    ]);
    expect(graph.some((node) => node["@type"] === "MusicGroup")).toBe(true);
    expect(graph.some((node) => node["@type"] === "FAQPage")).toBe(true);
    expect(graph.some((node) => node["@type"] === "MusicEvent")).toBe(true);
  });
});

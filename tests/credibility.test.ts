import { describe, expect, it } from "vitest";
import {
  BASE_SCORES,
  classifySource,
  corroborationBonus,
  isIrrelevantNoise,
  isTributeOrCover,
  scoreSignal,
} from "../src/lib/credibility";

describe("0-100 credibility scorer", () => {
  it("uses the exact base source scores", () => {
    expect(BASE_SCORES).toEqual({
      ticketmaster_with_onsale: 95,
      official_artist_site: 90,
      ticketmaster_no_onsale: 85,
      regional_promoter: 75,
      major_music_press: 70,
      small_blog: 30,
      social_speculation: 15,
    });
  });

  it("classifies Ticketmaster, official sites, press and social sources", () => {
    expect(classifySource({ sourceUrl: "https://www.ticketmaster.co.uk/event/1", hasOnsale: true })).toBe(
      "ticketmaster_with_onsale",
    );
    expect(classifySource({ sourceUrl: "https://www.oasisinet.com/live/" })).toBe("official_artist_site");
    expect(classifySource({ sourceName: "NME", sourceUrl: "https://www.nme.com/news" })).toBe("major_music_press");
    expect(classifySource({ sourceUrl: "https://www.reddit.com/r/oasis" })).toBe("social_speculation");
  });

  it("boosts on-sale and tour-announcement titles and penalises rumour language", () => {
    const boosted = scoreSignal({
      title: "Oasis announces tour and tickets on sale for European dates",
      sourceName: "NME",
      sourceUrl: "https://www.nme.com/news/oasis",
    });
    expect(boosted.boosts.map((item) => item.label)).toEqual(
      expect.arrayContaining(["tickets on sale", "announces tour", "european dates"]),
    );
    expect(boosted.total).toBeGreaterThan(70);

    const penalised = scoreSignal({
      title: "Pink Floyd reunion rumour: they might could reform",
      sourceName: "NME",
      sourceUrl: "https://www.nme.com/news/floyd",
    });
    expect(penalised.penalties.map((item) => item.label)).toEqual(
      expect.arrayContaining(["rumour", "might", "could"]),
    );
    expect(penalised.total).toBeLessThan(70);
  });

  it("filters tribute and cover-band noise", () => {
    expect(isTributeOrCover("Brit Floyd tribute band announces UK tour")).toBe(true);
    expect(isIrrelevantNoise("Dire Straits Legacy plays Milan", "Dire Straits")).toBe(true);
    expect(isIrrelevantNoise("Roger Waters Presents Legacy European dates", "Roger Waters")).toBe(true);
    expect(isIrrelevantNoise("Oasis Live 27 dates confirmed", "Oasis")).toBe(false);

    const tribute = scoreSignal({
      title: "Australian Pink Floyd cover band tribute tour",
      sourceName: "Small Blog",
      sourceUrl: "https://example.com/tribute",
    });
    expect(tribute.total).toBeLessThanOrEqual(30);
  });

  it("adds a corroboration bonus when independent sources agree", () => {
    expect(corroborationBonus(1)).toBe(0);
    expect(corroborationBonus(3)).toBe(12);

    const solo = scoreSignal({
      title: "Robert Plant announces tour dates",
      sourceName: "Louder",
      sourceUrl: "https://www.loudersound.com/news/plant",
      independentSourceCount: 1,
    });
    const corroborated = scoreSignal({
      title: "Robert Plant announces tour dates",
      sourceName: "Louder",
      sourceUrl: "https://www.loudersound.com/news/plant",
      independentSourceCount: 3,
    });
    expect(corroborated.corroboration).toBe(12);
    expect(corroborated.total).toBeGreaterThan(solo.total);
    expect(corroborated.total).toBeLessThanOrEqual(100);
  });

  it("clamps scores to the 0-100 range", () => {
    const high = scoreSignal({
      title: "Oasis announces tour, tickets on sale, European dates",
      sourceUrl: "https://www.ticketmaster.co.uk/oasis",
      hasOnsale: true,
      independentSourceCount: 8,
    });
    expect(high.total).toBe(100);

    const low = scoreSignal({
      title: "Rumour a tribute cover band might could reform",
      sourceUrl: "https://www.reddit.com/r/music",
    });
    expect(low.total).toBeGreaterThanOrEqual(0);
  });
});

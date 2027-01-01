import { describe, expect, it } from "vitest";
import { ARTISTS, assertArtistRegistryIntegrity, getArtistById, relatedArtists } from "../src/lib/artists";

describe("artist config and cross-link integrity", () => {
  it("registers the exact eleven-act Stage 1 roster", () => {
    expect(ARTISTS.map((artist) => artist.slug)).toEqual([
      "oasis",
      "robert-plant",
      "eric-clapton",
      "mark-knopfler",
      "david-gilmour",
      "roger-waters",
      "metallica",
      "guns-n-roses",
      "dire-straits",
      "pink-floyd",
      "led-zeppelin",
    ]);
    expect(ARTISTS.filter((artist) => artist.watchType === "active")).toHaveLength(8);
    expect(ARTISTS.filter((artist) => artist.watchType === "reunion")).toHaveLength(3);
    expect(ARTISTS.every((artist) => artist.onboardingStatus === "live")).toBe(true);
    expect(
      ARTISTS.every(
        (artist) =>
          artist.ownerSignOff?.signedOffBy === "Raghav Nair" &&
          artist.ownerSignOff.verifiedOfficialPage === true &&
          (artist.id === "guns-n-roses"
            ? artist.ownerSignOff.signedOffAt === "2026-12-25T12:56:00Z"
            : artist.ownerSignOff.signedOffAt === "2026-12-24T20:19:00Z"),
      ),
    ).toBe(true);
    expect(getArtistById("guns-n-roses")?.ticketmasterAttractionId).toBe("K8vZ9171C80");
    expect(getArtistById("guns-n-roses")?.tributeBlocklist).toContain("gansos rosas");
    expect(ARTISTS.every((artist) => !("musicBrainzId" in artist))).toBe(true);
    expect(getArtistById("robert-plant")?.sideProjectAllowlist).toEqual([
      "saving grace",
      "robert plant & saving grace",
      "robert plant and saving grace",
      "robert plant & alison krauss",
      "band of joy",
    ]);
    expect(getArtistById("roger-waters")?.tributeBlocklist).toContain("roger waters presents legacy");
    expect(getArtistById("pink-floyd")?.tributeBlocklist).toContain("roger waters presents legacy");
    expect(getArtistById("dire-straits")?.officialUrls.site).toBe("https://www.direstraits.com/");
    expect(getArtistById("oasis")?.ticketmasterAttractionId).toBe("K8vZ9171fw7");
    expect(getArtistById("robert-plant")?.ticketmasterAttractionId).toBe("K8vZ91712lf");
    expect(getArtistById("eric-clapton")?.ticketmasterAttractionId).toBe("K8vZ9171CFf");
    expect(getArtistById("mark-knopfler")?.ticketmasterAttractionId).toBe("K8vZ9171mSf");
    expect(getArtistById("david-gilmour")?.ticketmasterAttractionId).toBe("K8vZ9175Uz0");
    expect(getArtistById("roger-waters")?.ticketmasterAttractionId).toBe("K8vZ91712nV");
    expect(getArtistById("metallica")?.ticketmasterAttractionId).toBe("K8vZ9171G9V");
    expect(getArtistById("dire-straits")?.ticketmasterAttractionId).toBe("K8vZ9171CvV");
    expect(getArtistById("pink-floyd")?.ticketmasterAttractionId).toBeNull();
    expect(getArtistById("led-zeppelin")?.ticketmasterAttractionId).toBeNull();
    expect(ARTISTS.every((artist) => artist.artwork.squareUrl.startsWith("https://"))).toBe(true);
    expect(ARTISTS.every((artist) => !artist.artwork.squareUrl.includes("/art/"))).toBe(true);
    expect(getArtistById("pink-floyd")?.artwork.imageCredit).toBe(
      "Photo: TimDuncan (CC BY 3.0) · Wikimedia Commons",
    );
    expect(getArtistById("led-zeppelin")?.artwork.imageCredit).toBe(
      "Photo: Jim Summaria (CC BY-SA 3.0) · Wikimedia Commons",
    );
  });

  it("keeps stable ids, slugs and bidirectional relatedIds", () => {
    expect(() => assertArtistRegistryIntegrity()).not.toThrow();
    expect(getArtistById("mark-knopfler")?.relatedIds).toEqual(["dire-straits"]);
    expect(relatedArtists(getArtistById("pink-floyd")!).map((artist) => artist.id).sort()).toEqual([
      "david-gilmour",
      "roger-waters",
    ]);
    expect(getArtistById("david-gilmour")?.relatedIds).toEqual(["pink-floyd", "roger-waters"]);
    expect(getArtistById("roger-waters")?.relatedIds).toEqual(["pink-floyd", "david-gilmour"]);
    expect(getArtistById("robert-plant")?.relatedIds).toEqual(["led-zeppelin"]);
    expect(getArtistById("led-zeppelin")?.relatedIds).toEqual(["robert-plant"]);
  });
});

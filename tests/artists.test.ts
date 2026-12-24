import { describe, expect, it } from "vitest";
import { ARTISTS, assertArtistRegistryIntegrity, getArtistById, relatedArtists } from "../src/lib/artists";

describe("artist config and cross-link integrity", () => {
  it("registers the exact nine-act v1 roster", () => {
    expect(ARTISTS.map((artist) => artist.slug)).toEqual([
      "oasis",
      "mark-knopfler",
      "robert-plant",
      "david-gilmour",
      "roger-waters",
      "metallica",
      "dire-straits",
      "pink-floyd",
      "led-zeppelin",
    ]);
    expect(ARTISTS.filter((artist) => artist.watchType === "active")).toHaveLength(6);
    expect(ARTISTS.filter((artist) => artist.watchType === "reunion")).toHaveLength(3);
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

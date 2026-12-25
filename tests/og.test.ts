import { describe, expect, it, vi } from "vitest";
import { getArtistById } from "../src/lib/artists";
import { getBandRecord } from "../src/lib/board";
import { bandOgImage, bandOgStatus, boardOgImage } from "../src/lib/og";

describe("open graph cards", () => {
  it("labels touring and quiet bands without a roster count", () => {
    const oasis = getBandRecord("oasis");
    const metallica = getBandRecord("metallica");
    const gilmour = getBandRecord("david-gilmour");
    expect(oasis && bandOgStatus(oasis)).toEqual({
      touring: true,
      detail: "36 EU + UK · 6 US dates",
    });
    expect(metallica && bandOgStatus(metallica)).toEqual({
      touring: true,
      detail: "23 dates in 2027",
    });
    expect(gilmour && bandOgStatus(gilmour)).toEqual({
      touring: false,
      detail: "QUIET",
    });
  });

  it("still returns an image when artist photo fetches fail", async () => {
    const artist = getArtistById("oasis");
    const record = getBandRecord("oasis");
    expect(artist).toBeTruthy();
    expect(record).toBeTruthy();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    try {
      const board = await boardOgImage();
      const band = await bandOgImage(artist!, record!);
      expect(board).toBeInstanceOf(Response);
      expect(band).toBeInstanceOf(Response);
      expect(board.headers.get("content-type")).toContain("image/png");
      expect(band.headers.get("content-type")).toContain("image/png");
    } finally {
      fetchMock.mockRestore();
    }
  });
});

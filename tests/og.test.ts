import { describe, expect, it, vi } from "vitest";
import { getArtistById } from "../src/lib/artists";
import { getBandRecord } from "../src/lib/board";
import { bandOgImage, bandOgStatus, boardOgImage } from "../src/lib/og";
import {
  sampleMetallicaRecord,
  sampleOasisRecord,
  sampleQuietRecord,
} from "./fixtures/sample-board";

describe("open graph cards", () => {
  it("labels touring and quiet bands from fixed fixtures", () => {
    expect(bandOgStatus(sampleOasisRecord)).toEqual({
      touring: true,
      detail: "2 EU + UK · 3 US dates",
    });
    expect(bandOgStatus(sampleMetallicaRecord)).toEqual({
      touring: true,
      detail: "5 dates in 2027",
    });
    expect(bandOgStatus(sampleQuietRecord)).toEqual({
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

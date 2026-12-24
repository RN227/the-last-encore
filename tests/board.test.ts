import { describe, expect, it } from "vitest";
import { loadBoard } from "../src/lib/board";

describe("24 Dec 2026 verified board baseline", () => {
  const board = loadBoard();

  it("stores all ten acts", () => {
    expect(board.bands.map((band) => band.artistId)).toEqual([
      "oasis",
      "robert-plant",
      "eric-clapton",
      "mark-knopfler",
      "david-gilmour",
      "roger-waters",
      "metallica",
      "dire-straits",
      "pink-floyd",
      "led-zeppelin",
    ]);
  });

  it("keeps the locked European date counts and next shows", () => {
    const byId = Object.fromEntries(board.bands.map((band) => [band.artistId, band]));
    expect(byId.oasis.status).toBe("touring");
    expect(byId.oasis.upcoming).toHaveLength(36);
    expect(byId.oasis.upcoming[0]).toMatchObject({
      date: "2027-05-21",
      city: "Glasgow",
      venue: "Celtic Park",
    });

    expect(byId["robert-plant"].status).toBe("touring");
    expect(byId["robert-plant"].upcoming).toHaveLength(14);
    expect(byId["robert-plant"].upcoming[0]).toMatchObject({
      date: "2027-06-19",
      city: "London",
      venue: "Hampton Court Palace",
    });

    expect(byId["eric-clapton"].status).toBe("touring");
    expect(byId["eric-clapton"].upcoming.map((concert) => [concert.date, concert.city, concert.venue])).toEqual([
      ["2027-05-05", "Zagreb", "Arena Zagreb"],
      ["2027-05-07", "Sofia", "Arena 8888 Sofia"],
      ["2027-05-10", "Budapest", "MVM Dome"],
      ["2027-05-12", "Łódź", "Atlas Arena"],
      ["2027-05-17", "Birmingham", "bp pulse LIVE"],
      ["2027-05-20", "London", "Royal Albert Hall"],
      ["2027-05-21", "London", "Royal Albert Hall"],
      ["2027-05-23", "London", "Royal Albert Hall"],
      ["2027-05-24", "London", "Royal Albert Hall"],
    ]);

    for (const id of [
      "mark-knopfler",
      "david-gilmour",
      "roger-waters",
      "metallica",
      "dire-straits",
      "pink-floyd",
      "led-zeppelin",
    ]) {
      expect(byId[id].status).toBe("quiet");
      expect(byId[id].upcoming).toHaveLength(0);
    }
  });
});

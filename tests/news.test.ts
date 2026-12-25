import { describe, expect, it } from "vitest";
import { ARTISTS, getArtistById } from "../src/lib/artists";
import { filterNewsForArtist, type RawNewsItem } from "../src/lib/news";

function item(title: string): RawNewsItem {
  return {
    title,
    sourceName: "NME",
    sourceUrl: "https://www.nme.com/news/example",
    publishedAt: "2026-12-01T00:00:00.000Z",
  };
}

describe("news noise filter", () => {
  it("keeps current tour headlines and drops tribute, commentary and retrospective noise", () => {
    const oasis = getArtistById("oasis")!;
    const kept = filterNewsForArtist(
      [
        item("Oasis announce UK tour for 2027, including a historic return to Knebworth"),
        item("Brit Floyd tribute band announces UK tour"),
        item("Oasis farmhouse goes on sale"),
      ],
      oasis,
    );
    expect(kept.map((row) => row.title)).toEqual([
      "Oasis announce UK tour for 2027, including a historic return to Knebworth",
    ]);
  });

  it("drops unrelated Roger Waters and Metallica headlines that only mention tour", () => {
    const waters = getArtistById("roger-waters")!;
    const metallica = getArtistById("metallica")!;
    expect(
      filterNewsForArtist(
        [item("Roger Waters slams Ed Sheeran over Macklemore’s tour exit")],
        waters,
      ),
    ).toEqual([]);
    expect(
      filterNewsForArtist(
        [item("KNOCKED LOOSE Continue Tour With METALLICA After ISAAC HALE Gets Hit By Car")],
        metallica,
      ),
    ).toEqual([]);
    expect(
      filterNewsForArtist(
        [item("Metallica Announce 2027 North American Tour Dates with Limp Bizkit")],
        metallica,
      ),
    ).toHaveLength(1);
    expect(
      filterNewsForArtist(
        [item("Here's what Metallica played as they ended the 'M72' tour with their second London gig")],
        metallica,
      ),
    ).toEqual([]);
    expect(
      filterNewsForArtist(
        [item('The 2019 show Mark Knopfler always wanted to be his last gig: "A lovely way to finish"')],
        getArtistById("mark-knopfler")!,
      ),
    ).toEqual([]);
    expect(
      filterNewsForArtist(
        [item("AVATAR Announce 2027 Tour Around Metallica Shows")],
        metallica,
      ),
    ).toEqual([]);
  });

  it("keeps current reunion denials and drops historical reunion retrospectives", () => {
    const floyd = getArtistById("pink-floyd")!;
    const zeppelin = getArtistById("led-zeppelin")!;
    const straits = getArtistById("dire-straits")!;
    expect(
      filterNewsForArtist(
        [item("In 1979, Pink Floyd made the biggest hit they ever had. During their reunion, David Gilmour refused to play it")],
        floyd,
      ),
    ).toEqual([]);
    expect(
      filterNewsForArtist(
        [item("Led Zeppelin reunion: Robert Plant says one-off show was always his plan")],
        zeppelin,
      ),
    ).toHaveLength(1);
    expect(
      filterNewsForArtist(
        [item('They might be Gen-Z\'s new favourite band, but the chances of a Dire Straits reunion are "nil"')],
        straits,
      ),
    ).toHaveLength(1);
    expect(ARTISTS).toHaveLength(11);
  });
});

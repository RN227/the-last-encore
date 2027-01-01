export type EntityLinks = {
  official: string;
  wikipedia: string;
  wikidata: string;
};

// Official sites come from the signed-off artist registry.
// Wikipedia titles and Wikidata Q-IDs were verified against the Wikipedia
// pageprops API and Wikidata sitelinks/labels before being stored here.
export const ENTITY_LINKS: Record<string, EntityLinks> = {
  oasis: {
    official: "https://www.oasisinet.com/",
    wikipedia: "https://en.wikipedia.org/wiki/Oasis_(band)",
    wikidata: "https://www.wikidata.org/wiki/Q382890",
  },
  "robert-plant": {
    official: "https://www.robertplant.com/",
    wikipedia: "https://en.wikipedia.org/wiki/Robert_Plant",
    wikidata: "https://www.wikidata.org/wiki/Q428223",
  },
  "eric-clapton": {
    official: "https://ericclapton.com/",
    wikipedia: "https://en.wikipedia.org/wiki/Eric_Clapton",
    wikidata: "https://www.wikidata.org/wiki/Q48187",
  },
  "mark-knopfler": {
    official: "https://www.markknopfler.com/",
    wikipedia: "https://en.wikipedia.org/wiki/Mark_Knopfler",
    wikidata: "https://www.wikidata.org/wiki/Q185343",
  },
  "david-gilmour": {
    official: "https://www.davidgilmour.com/",
    wikipedia: "https://en.wikipedia.org/wiki/David_Gilmour",
    wikidata: "https://www.wikidata.org/wiki/Q178517",
  },
  "roger-waters": {
    official: "https://rogerwaters.com/",
    wikipedia: "https://en.wikipedia.org/wiki/Roger_Waters",
    wikidata: "https://www.wikidata.org/wiki/Q180861",
  },
  metallica: {
    official: "https://www.metallica.com/",
    wikipedia: "https://en.wikipedia.org/wiki/Metallica",
    wikidata: "https://www.wikidata.org/wiki/Q15920",
  },
  "guns-n-roses": {
    official: "https://www.gunsnroses.com/",
    wikipedia: "https://en.wikipedia.org/wiki/Guns_N%27_Roses",
    wikidata: "https://www.wikidata.org/wiki/Q11895",
  },
  "dire-straits": {
    official: "https://www.direstraits.com/",
    wikipedia: "https://en.wikipedia.org/wiki/Dire_Straits",
    wikidata: "https://www.wikidata.org/wiki/Q50040",
  },
  "pink-floyd": {
    official: "https://www.pinkfloyd.com/",
    wikipedia: "https://en.wikipedia.org/wiki/Pink_Floyd",
    wikidata: "https://www.wikidata.org/wiki/Q2306",
  },
  "led-zeppelin": {
    official: "https://www.ledzeppelin.com/",
    wikipedia: "https://en.wikipedia.org/wiki/Led_Zeppelin",
    wikidata: "https://www.wikidata.org/wiki/Q2331",
  },
};

export function sameAsForArtist(artistId: string): string[] {
  const links = ENTITY_LINKS[artistId];
  if (!links) {
    throw new Error(`Missing verified sameAs links for ${artistId}`);
  }
  return [links.official, links.wikipedia, links.wikidata];
}

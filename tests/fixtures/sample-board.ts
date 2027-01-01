import type { Artist, BandRecord, Concert, Signal } from "../../src/lib/schema";

function concert(partial: Partial<Concert> & Pick<Concert, "id" | "date" | "venue" | "city" | "countryCode">): Concert {
  return {
    ticketUrl: "https://www.ticketmaster.com/event/example",
    sourceName: "Ticketmaster",
    sourceUrl: "https://www.ticketmaster.com/event/example",
    onSaleAt: null,
    soldOut: false,
    ...partial,
  };
}

function signal(partial: Partial<Signal> & Pick<Signal, "id" | "title" | "credibility">): Signal {
  return {
    sourceName: "NME",
    sourceUrl: "https://www.nme.com/news/example",
    publishedAt: "2026-12-01T00:00:00.000Z",
    breakdown: {
      sourceKind: "major_music_press",
      base: 70,
      boosts: [],
      penalties: [],
      corroboration: 0,
      total: partial.credibility,
    },
    ...partial,
  };
}

export const sampleOasisArtist = {
  id: "oasis",
  slug: "oasis",
  name: "Oasis",
  aliases: ["Oasis"],
  watchType: "active",
  relatedIds: [],
  newsQuery: "Oasis tour",
  officialSite: "https://www.oasisinet.com/",
  ticketmasterKeyword: "Oasis",
  onboardingStatus: "live",
  officialUrls: {
    site: "https://www.oasisinet.com/",
    tourPage: "https://www.oasisinet.com/live/",
  },
  artwork: {
    squareUrl: "https://example.com/oasis.jpg",
    dominantColor: "#312624",
    source: "ticketmaster",
    imageCredit: "Photo via Ticketmaster",
    imageCreditUrl: "https://www.ticketmaster.com",
  },
  tributeBlocklist: [],
  sideProjectAllowlist: [],
  ownerSignOff: {
    signedOffBy: "Fixture",
    signedOffAt: "2026-12-24T20:19:00Z",
    verifiedOfficialPage: true,
  },
  ticketmasterAttractionId: "K8vZ9171fw7",
} satisfies Artist;

export const sampleFloydArtist = {
  ...sampleOasisArtist,
  id: "pink-floyd",
  slug: "pink-floyd",
  name: "Pink Floyd",
  aliases: ["Pink Floyd"],
  watchType: "reunion",
  newsQuery: '"Pink Floyd" reunion',
  officialSite: "https://www.pinkfloyd.com/",
  ticketmasterKeyword: "Pink Floyd",
  officialUrls: {
    site: "https://www.pinkfloyd.com/",
    tourPage: "https://www.pinkfloyd.com/latest/",
  },
  ticketmasterAttractionId: null,
} satisfies Artist;

export const sampleOasisRecord: BandRecord = {
  artistId: "oasis",
  status: "touring",
  verdict: "Verified European dates are on the books. Next: 2027-05-21 · Celtic Park, Glasgow (GB).",
  credibility: 100,
  citations: [],
  upcoming: [
    concert({
      id: "oasis-2027-05-21-glasgow",
      date: "2027-05-21",
      venue: "Celtic Park",
      city: "Glasgow",
      countryCode: "GB",
      soldOut: true,
      ticketUrl: "https://www.oasisinet.com/",
      sourceName: "Oasis official site",
      sourceUrl: "https://www.oasisinet.com/",
    }),
    concert({
      id: "oasis-2027-05-22-glasgow",
      date: "2027-05-22",
      venue: "Celtic Park",
      city: "Glasgow",
      countryCode: "GB",
      soldOut: true,
      ticketUrl: "https://www.oasisinet.com/",
      sourceName: "Oasis official site",
      sourceUrl: "https://www.oasisinet.com/",
    }),
  ],
  upcomingUs: [
    concert({
      id: "oasis-2027-08-10-foxborough",
      date: "2027-08-10",
      venue: "Gillette Stadium",
      city: "Foxborough, MA",
      countryCode: "US",
    }),
    concert({
      id: "oasis-2027-08-11-foxborough",
      date: "2027-08-11",
      venue: "Gillette Stadium",
      city: "Foxborough, MA",
      countryCode: "US",
    }),
    concert({
      id: "oasis-2027-08-14-east-rutherford",
      date: "2027-08-14",
      venue: "MetLife Stadium",
      city: "East Rutherford, NJ",
      countryCode: "US",
    }),
  ],
  lastPlayed: {
    date: "2025-09-28",
    venue: "Wembley Stadium",
    city: "London",
    country: "England, UK",
    countryCode: "GB",
    sourceName: "Oasis official site",
    sourceUrl: "https://www.oasisinet.com/live/page/2/",
    note: "Fixture last EU show.",
  },
  lastUsShow: {
    date: "2025-09-07",
    venue: "Rose Bowl",
    city: "Pasadena, CA",
    country: "United States",
    countryCode: "US",
    sourceName: "Oasis official site",
    sourceUrl: "https://oasisinet.com/live/",
    note: "Fixture last US show.",
  },
  signals: [
    signal({ id: "oasis-1", title: "Oasis confirm Live '27 stadium run", credibility: 100 }),
  ],
  nextOnSaleAt: null,
  prediction: null,
};

export const sampleMetallicaRecord: BandRecord = {
  artistId: "metallica",
  status: "quiet",
  verdict: "No verified European dates announced.",
  credibility: 88,
  citations: [],
  upcoming: [],
  upcomingUs: [
    "2027-01-28",
    "2027-01-30",
    "2027-02-04",
    "2027-02-06",
    "2027-02-18",
  ].map((date) =>
    concert({
      id: `metallica-${date}-las-vegas`,
      date,
      venue: "Sphere",
      city: "Las Vegas, NV",
      countryCode: "US",
      soldOut: true,
    }),
  ),
  lastPlayed: {
    date: "2026-07-05",
    venue: "London Stadium",
    city: "London",
    country: "England, UK",
    countryCode: "GB",
    sourceName: "Metallica official tour page",
    sourceUrl: "https://www.metallica.com/tour/",
    note: "Fixture last EU show.",
  },
  lastUsShow: {
    date: "2026-11-21",
    venue: "Mohegan Sun Arena",
    city: "Uncasville, CT",
    country: "United States",
    countryCode: "US",
    sourceName: "Metallica official tour page",
    sourceUrl: "https://www.metallica.com/tour/2026-11-21-uncasville-connecticut.html",
    note: "Fixture last US show.",
  },
  signals: [],
  nextOnSaleAt: null,
  prediction: null,
};

export const samplePlantRecord: BandRecord = {
  artistId: "robert-plant",
  status: "touring",
  verdict: "Verified European dates are on the books.",
  credibility: 98,
  citations: [],
  upcoming: [
    concert({
      id: "robert-plant-2027-06-19-london",
      date: "2027-06-19",
      venue: "Hampton Court Palace",
      city: "London",
      countryCode: "GB",
      sourceName: "Pollstar",
      sourceUrl: "https://news.pollstar.com/example",
      ticketUrl: null,
    }),
    concert({
      id: "robert-plant-2027-06-21-birmingham",
      date: "2027-06-21",
      venue: "Birmingham Town Hall",
      city: "Birmingham",
      countryCode: "GB",
      sourceName: "Pollstar",
      sourceUrl: "https://news.pollstar.com/example",
      ticketUrl: null,
    }),
    concert({
      id: "robert-plant-2027-06-22-bristol",
      date: "2027-06-22",
      venue: "Bristol Beacon",
      city: "Bristol",
      countryCode: "GB",
      sourceName: "Pollstar",
      sourceUrl: "https://news.pollstar.com/example",
      ticketUrl: null,
    }),
  ],
  upcomingUs: [],
  lastPlayed: {
    date: "2026-12-03",
    venue: "Royal Albert Hall",
    city: "London",
    country: "England, UK",
    countryCode: "GB",
    sourceName: "Setlist.fm",
    sourceUrl: "https://www.setlist.fm/example",
    note: "Fixture last EU show.",
  },
  lastUsShow: {
    date: "2026-10-15",
    venue: "Chicago Theatre",
    city: "Chicago, IL",
    country: "United States",
    countryCode: "US",
    sourceName: "Setlist.fm",
    sourceUrl: "https://www.setlist.fm/example",
    note: "Fixture last US show.",
  },
  signals: [],
  nextOnSaleAt: null,
  prediction: null,
};

export const sampleQuietRecord: BandRecord = {
  artistId: "david-gilmour",
  status: "quiet",
  verdict: "No verified European dates announced.",
  credibility: null,
  citations: [],
  upcoming: [],
  upcomingUs: [],
  lastPlayed: {
    date: "2024-10-15",
    venue: "Royal Albert Hall",
    city: "London",
    country: "England, UK",
    countryCode: "GB",
    sourceName: "Wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Luck_and_Strange_Tour",
    note: "Fixture last EU show.",
  },
  lastUsShow: {
    date: "2024-11-10",
    venue: "Madison Square Garden",
    city: "New York, NY",
    country: "United States",
    countryCode: "US",
    sourceName: "Wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Luck_and_Strange_(tour)",
    note: "Fixture last US show.",
  },
  signals: [],
  nextOnSaleAt: null,
  prediction: null,
};

export const sampleFloydRecord: BandRecord = {
  ...sampleQuietRecord,
  artistId: "pink-floyd",
  lastPlayed: {
    date: "2005-07-02",
    venue: "Hyde Park (Live 8)",
    city: "London",
    country: "England, UK",
    countryCode: "GB",
    sourceName: "Wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Live_8_concert,_London",
    note: "Fixture last EU show.",
  },
  lastUsShow: {
    date: "1994-07-18",
    venue: "Giants Stadium",
    city: "East Rutherford, NJ",
    country: "United States",
    countryCode: "US",
    sourceName: "Wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/The_Division_Bell_Tour",
    note: "Fixture last US show.",
  },
};

export const sampleRegionCards = [
  { status: "touring" as const, dates: sampleOasisRecord.upcoming },
  { status: "touring" as const, dates: samplePlantRecord.upcoming },
  { status: "quiet" as const, dates: [] as Concert[] },
];

export const sampleUsRegionCards = [
  { status: "touring" as const, dates: sampleOasisRecord.upcomingUs },
  { status: "touring" as const, dates: sampleMetallicaRecord.upcomingUs },
  { status: "quiet" as const, dates: [] as Concert[] },
];

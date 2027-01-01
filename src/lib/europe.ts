export const EU27 = [
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
] as const;

export const EUROPE_30 = [...EU27, "GB", "CH", "NO"] as const;
export const BOARD_COUNTRY_CODES = [...EUROPE_30, "US"] as const;

export type EuropeCountryCode = (typeof EUROPE_30)[number];
export type BoardCountryCode = (typeof BOARD_COUNTRY_CODES)[number];

const EUROPE_SET = new Set<string>(EUROPE_30);

const COUNTRY_ALIASES: Record<string, EuropeCountryCode> = {
  AT: "AT",
  AUSTRIA: "AT",
  BE: "BE",
  BELGIUM: "BE",
  BG: "BG",
  BULGARIA: "BG",
  HR: "HR",
  CROATIA: "HR",
  CY: "CY",
  CYPRUS: "CY",
  CZ: "CZ",
  CZECHIA: "CZ",
  "CZECH REPUBLIC": "CZ",
  DK: "DK",
  DENMARK: "DK",
  EE: "EE",
  ESTONIA: "EE",
  FI: "FI",
  FINLAND: "FI",
  FR: "FR",
  FRANCE: "FR",
  DE: "DE",
  GERMANY: "DE",
  GR: "GR",
  GREECE: "GR",
  HU: "HU",
  HUNGARY: "HU",
  IE: "IE",
  IRELAND: "IE",
  IT: "IT",
  ITALY: "IT",
  LV: "LV",
  LATVIA: "LV",
  LT: "LT",
  LITHUANIA: "LT",
  LU: "LU",
  LUXEMBOURG: "LU",
  MT: "MT",
  MALTA: "MT",
  NL: "NL",
  NETHERLANDS: "NL",
  HOLLAND: "NL",
  "THE NETHERLANDS": "NL",
  PL: "PL",
  POLAND: "PL",
  PT: "PT",
  PORTUGAL: "PT",
  RO: "RO",
  ROMANIA: "RO",
  SK: "SK",
  SLOVAKIA: "SK",
  SI: "SI",
  SLOVENIA: "SI",
  ES: "ES",
  SPAIN: "ES",
  SE: "SE",
  SWEDEN: "SE",
  GB: "GB",
  UK: "GB",
  "UNITED KINGDOM": "GB",
  ENGLAND: "GB",
  SCOTLAND: "GB",
  WALES: "GB",
  "NORTHERN IRELAND": "GB",
  CH: "CH",
  SWITZERLAND: "CH",
  NO: "NO",
  NORWAY: "NO",
};

export const EUROPE_COUNTRY_NAME: Record<EuropeCountryCode, string> = {
  AT: "Austria",
  BE: "Belgium",
  BG: "Bulgaria",
  HR: "Croatia",
  CY: "Cyprus",
  CZ: "Czechia",
  DK: "Denmark",
  EE: "Estonia",
  FI: "Finland",
  FR: "France",
  DE: "Germany",
  GR: "Greece",
  HU: "Hungary",
  IE: "Ireland",
  IT: "Italy",
  LV: "Latvia",
  LT: "Lithuania",
  LU: "Luxembourg",
  MT: "Malta",
  NL: "Netherlands",
  PL: "Poland",
  PT: "Portugal",
  RO: "Romania",
  SK: "Slovakia",
  SI: "Slovenia",
  ES: "Spain",
  SE: "Sweden",
  GB: "United Kingdom",
  CH: "Switzerland",
  NO: "Norway",
};

export function normalizeCountryCode(input: string | null | undefined): EuropeCountryCode | null {
  if (!input) return null;
  const key = input.trim().toUpperCase();
  return COUNTRY_ALIASES[key] ?? null;
}

export function normalizeBoardCountryCode(input: string | null | undefined): BoardCountryCode | null {
  if (!input) return null;
  const key = input.trim().toUpperCase();
  if (key === "US" || key === "USA" || key === "UNITED STATES" || key === "UNITED STATES OF AMERICA") {
    return "US";
  }
  return normalizeCountryCode(input);
}

export function isEurope30(country: string | null | undefined): boolean {
  const code = normalizeCountryCode(country) ?? (country ?? "").trim().toUpperCase();
  return EUROPE_SET.has(code);
}

export function filterEurope30Events<T extends { countryCode?: string | null; country?: string | null }>(
  events: T[],
): T[] {
  return events.filter((event) => isEurope30(event.countryCode ?? event.country));
}

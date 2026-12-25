import { describe, expect, it } from "vitest";
import { EUROPE_30, EU27, filterEurope30Events, isEurope30, normalizeCountryCode } from "../src/lib/europe";

describe("EU30 country filter", () => {
  it("covers EU27 plus GB, CH and NO", () => {
    expect(EU27).toHaveLength(27);
    expect(EUROPE_30).toHaveLength(30);
    expect(EUROPE_30).toEqual(expect.arrayContaining(["GB", "CH", "NO", "IE", "DE"]));
  });

  it("accepts the 30 tracked countries and common aliases", () => {
    expect(isEurope30("GB")).toBe(true);
    expect(isEurope30("UK")).toBe(true);
    expect(isEurope30("Switzerland")).toBe(true);
    expect(isEurope30("NO")).toBe(true);
    expect(normalizeCountryCode("Holland")).toBe("NL");
  });

  it("rejects countries outside the Europe-30 set", () => {
    expect(isEurope30("US")).toBe(false);
    expect(isEurope30("CA")).toBe(false);
    expect(isEurope30("RS")).toBe(false);
    expect(isEurope30("AU")).toBe(false);
  });

  it("filters Ticketmaster-style events to Europe-30", () => {
    const events = [
      { id: "1", countryCode: "GB" },
      { id: "2", countryCode: "US" },
      { id: "3", countryCode: "CH" },
      { id: "4", country: "Norway" },
      { id: "5", countryCode: "JP" },
    ];
    expect(filterEurope30Events(events).map((event) => event.id)).toEqual(["1", "3", "4"]);
  });
});

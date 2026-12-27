import { describe, expect, it } from "vitest";
import {
  SIGNAL_LOG_DESCRIPTION,
  SIGNAL_LOG_EMPTY,
  signalCountLabel,
  signalLogDefaultOpen,
  signalLogEmpty,
} from "../src/lib/signal-log";

describe("signal log disclosure defaults", () => {
  it("starts collapsed when an act has signals", () => {
    expect(signalLogDefaultOpen(8)).toBe(false);
    expect(signalCountLabel(8)).toBe("8 signals");
  });

  it("starts expanded when an act has no signals", () => {
    expect(signalLogDefaultOpen(0)).toBe(true);
    expect(signalCountLabel(0)).toBe("0 signals");
    expect(SIGNAL_LOG_EMPTY).toBe("No corroborated European tour or reunion signals yet.");
    expect(signalLogEmpty("us")).toBe("No corroborated US tour or reunion signals yet.");
  });

  it("keeps the signal log explainer", () => {
    expect(SIGNAL_LOG_DESCRIPTION).toBe(
      "Verified press mentions, official hints, and filtered rumour checks from major music outlets. Acts move to Rumour Heating Up only once corroborated signals reach 70/100.",
    );
    expect(signalCountLabel(1)).toBe("1 signal");
  });
});

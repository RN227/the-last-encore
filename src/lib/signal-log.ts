export const SIGNAL_LOG_DESCRIPTION =
  "Verified press mentions, official hints, and filtered rumour checks from major music outlets. Acts move to Rumour Heating Up only once corroborated signals reach 70/100.";

export const SIGNAL_LOG_EMPTY = "No corroborated European tour or reunion signals yet.";

export function signalLogEmpty(region: "europe" | "us" = "europe"): string {
  return region === "us"
    ? "No corroborated US tour or reunion signals yet."
    : SIGNAL_LOG_EMPTY;
}

export function signalLogDefaultOpen(signalCount: number): boolean {
  return signalCount === 0;
}

export function signalCountLabel(signalCount: number): string {
  return signalCount === 1 ? "1 signal" : `${signalCount} signals`;
}

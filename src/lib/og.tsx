import { ImageResponse } from "next/og";
import { statusLabel } from "./board";
import type { Artist, BandRecord } from "./schema";

export const OG_SIZE = { width: 1200, height: 630 };

export function boardOgImage(scannedAt: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0C0C0B",
          color: "#F2EDE4",
          padding: "64px",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 22, letterSpacing: 8, color: "#9B9488" }}>EUROPEAN TOUR & REUNION RADAR</div>
          <div style={{ fontSize: 108, lineHeight: 1, marginTop: 18 }}>ENCORE</div>
          <div style={{ fontSize: 32, color: "#9B9488", marginTop: 18 }}>9 Classic-Rock Legends</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#9B9488" }}>
          <div>Dark vinyl status board</div>
          <div>{scannedAt.slice(0, 10)}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}

export function bandOgImage(artist: Artist, record: BandRecord) {
  const next = record.upcoming[0];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0C0C0B",
          color: "#F2EDE4",
          padding: "64px",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", color: "#9B9488", fontSize: 22 }}>
          <div>ENCORE</div>
          <div>{artist.watchType === "reunion" ? "REUNION WATCH" : "ACTIVE WATCH"}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, lineHeight: 1 }}>{artist.name}</div>
          <div style={{ marginTop: 20, fontSize: 28, color: "#E5A93C" }}>{statusLabel(record.status)}</div>
          <div style={{ marginTop: 16, fontSize: 26, color: "#9B9488", maxWidth: 980 }}>{record.verdict}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#9B9488" }}>
          <div>
            {next ? `${next.date} · ${next.city} · ${next.countryCode}` : "No verified European dates announced"}
          </div>
          <div>{record.credibility !== null ? `${record.credibility}/100` : "Quiet"}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}

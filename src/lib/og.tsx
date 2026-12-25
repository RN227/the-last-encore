import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { formatUpcomingDateCount, statusLabel } from "./board";
import type { Artist, BandRecord } from "./schema";

export const OG_SIZE = { width: 1200, height: 630 };

async function artworkDataUrl(squareUrl: string, slug: string): Promise<string | null> {
  if (squareUrl.startsWith("https://")) {
    try {
      const response = await fetch(squareUrl);
      if (response.ok) {
        const bytes = Buffer.from(await response.arrayBuffer());
        return `data:image/jpeg;base64,${bytes.toString("base64")}`;
      }
    } catch {
      // Fall through to the local verified cover.
    }
  }

  const localPath = squareUrl.startsWith("/art/") ? squareUrl : `/art/${slug}.jpg`;
  try {
    const file = await readFile(path.join(process.cwd(), "public", localPath));
    return `data:image/jpeg;base64,${file.toString("base64")}`;
  } catch {
    return null;
  }
}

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
          background: "#0B0B0C",
          color: "#F2EEE6",
          padding: "64px",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 22, letterSpacing: 8, color: "#8E8A82" }}>EUROPE CLASSIC-ROCK GIG BOARD</div>
          <div style={{ fontSize: 72, lineHeight: 1, marginTop: 18 }}>THE LAST ENCORE</div>
          <div style={{ fontSize: 32, color: "#8E8A82", marginTop: 18 }}>Ten acts · EU and UK</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#8E8A82" }}>
          <div>Editorial gig board</div>
          <div>{scannedAt.slice(0, 10)}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}

export async function bandOgImage(artist: Artist, record: BandRecord) {
  const next = record.upcoming[0];
  const art = await artworkDataUrl(artist.artwork.squareUrl, artist.slug);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0B0B0C",
          color: "#F2EEE6",
          padding: "56px",
          fontFamily: "Georgia, serif",
        }}
      >
        {art ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={art} alt="" width={280} height={280} style={{ objectFit: "cover" }} />
        ) : (
          <div style={{ width: 280, height: 280, background: artist.artwork.dominantColor }} />
        )}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            marginLeft: 40,
            flex: 1,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", color: "#8E8A82", fontSize: 22 }}>
            <div>THE LAST ENCORE</div>
            <div>{artist.watchType === "reunion" ? "REUNION WATCH" : "ACTIVE WATCH"}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 72, lineHeight: 1 }}>{artist.name}</div>
            <div style={{ marginTop: 18, fontSize: 28, color: record.status === "quiet" ? "#8E8A82" : "#E0483E" }}>
              {statusLabel(record.status)}
            </div>
            <div style={{ marginTop: 14, fontSize: 24, color: "#8E8A82" }}>
              {next ? `${next.date} · ${next.city} · ${next.venue}` : "No verified European dates announced"}
            </div>
          </div>
          <div style={{ fontSize: 22, color: "#8E8A82" }}>
            {record.upcoming.length > 0 ? formatUpcomingDateCount(record.upcoming) : "Quiet"}
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}

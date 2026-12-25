import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import React from "react";
import sharp from "sharp";
import { getArtistById } from "./artists";
import { formatUpcomingDateCount } from "./board";
import type { Artist, BandRecord } from "./schema";

export const OG_SIZE = { width: 1200, height: 630 };

const CANVAS = "#09090b";
const INK = "#F6F2EA";
const MUTED = "#ABA69E";
const AMBER = "#E89B4F";
const LIVE = "#39C07C";
const FEATURED_ARTIST_IDS = ["oasis", "metallica", "robert-plant", "guns-n-roses"] as const;

type OgFont = {
  name: string;
  data: Buffer;
  style: "normal" | "italic";
  weight: 400 | 500 | 600;
};

let fontsCache: Promise<OgFont[]> | null = null;

function fontPath(file: string): string {
  return join(process.cwd(), "src/lib/fonts", file);
}

async function loadOgFonts(): Promise<OgFont[]> {
  fontsCache ??= Promise.all([
    readFile(fontPath("Newsreader-500-Italic.ttf")),
    readFile(fontPath("SourceSans3-400.ttf")),
    readFile(fontPath("SourceSans3-600.ttf")),
    readFile(fontPath("JetBrainsMono-500.ttf")),
  ]).then(([newsreader, sans, sansSemibold, mono]) => [
    { name: "Newsreader", data: newsreader, style: "italic" as const, weight: 500 as const },
    { name: "Source Sans 3", data: sans, style: "normal" as const, weight: 400 as const },
    { name: "Source Sans 3", data: sansSemibold, style: "normal" as const, weight: 600 as const },
    { name: "JetBrains Mono", data: mono, style: "normal" as const, weight: 500 as const },
  ]);
  try {
    return await fontsCache;
  } catch {
    fontsCache = null;
    return [];
  }
}

async function artworkDataUrl(
  url: string,
  width: number,
  height: number,
  position: "attention" | "centre" = "attention",
): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "TheLastEncore/1.0 (artist photo)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const input = Buffer.from(await response.arrayBuffer());
    if (input.byteLength < 32) return null;
    const jpeg = await sharp(input)
      .rotate()
      .resize(width, height, { fit: "cover", position })
      .jpeg({ quality: 84, mozjpeg: true })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

function Wordmark({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end" }}>
      <div
        style={{
          fontFamily: "Newsreader",
          fontStyle: "italic",
          fontWeight: 500,
          fontSize: size,
          lineHeight: 0.92,
          letterSpacing: -1.5,
          color: INK,
        }}
      >
        The Last Encore
      </div>
      <div
        style={{
          fontFamily: "Newsreader",
          fontStyle: "italic",
          fontWeight: 500,
          fontSize: size,
          lineHeight: 0.92,
          color: AMBER,
        }}
      >
        .
      </div>
    </div>
  );
}

export function bandOgStatus(record: BandRecord): { touring: boolean; detail: string } {
  const europe = record.upcoming;
  const us = record.upcomingUs;
  if (europe.length === 0 && us.length === 0) {
    return { touring: false, detail: "QUIET" };
  }
  if (europe.length > 0 && us.length > 0) {
    return { touring: true, detail: `${europe.length} EU + UK · ${us.length} US dates` };
  }
  if (us.length > 0) {
    return { touring: true, detail: formatUpcomingDateCount(us) };
  }
  return { touring: true, detail: formatUpcomingDateCount(europe) };
}

function fallbackCard(title: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: CANVAS,
          color: INK,
          padding: "56px",
          fontFamily: "Source Sans 3",
        }}
      >
        <Wordmark size={64} />
        <div style={{ display: "flex", fontFamily: "Newsreader", fontStyle: "italic", fontSize: 56 }}>{title}</div>
        <div style={{ display: "flex", fontFamily: "JetBrains Mono", fontSize: 22, color: MUTED }}>thelastencore.com</div>
      </div>
    ),
    { ...OG_SIZE, fonts: [] },
  );
}

export async function boardOgImage() {
  try {
    const fonts = await loadOgFonts();
    const featured = FEATURED_ARTIST_IDS.map((id) => getArtistById(id)).filter((artist): artist is Artist => Boolean(artist));
    const photos = await Promise.all(
      featured.map(async (artist) => ({
        artist,
        src: await artworkDataUrl(artist.artwork.squareUrl, 520, 520, "centre"),
      })),
    );

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            background: CANVAS,
            color: INK,
            padding: "48px",
            fontFamily: "Source Sans 3",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: 560,
              paddingRight: 28,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <Wordmark size={68} />
              <div
                style={{
                  display: "flex",
                  marginTop: 28,
                  fontFamily: "Source Sans 3",
                  fontWeight: 600,
                  fontSize: 30,
                  color: INK,
                }}
              >
                Before the amps go quiet.
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: 12,
                  fontFamily: "Source Sans 3",
                  fontSize: 22,
                  color: MUTED,
                }}
              >
                Live dates & reunion whispers · EU, UK & US
              </div>
            </div>
            <div style={{ display: "flex", fontFamily: "JetBrains Mono", fontSize: 20, color: MUTED }}>
              thelastencore.com
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              width: 544,
              height: 534,
              alignContent: "space-between",
              justifyContent: "space-between",
            }}
          >
            {photos.map(({ artist, src }) => (
              <div
                key={artist.id}
                style={{
                  display: "flex",
                  position: "relative",
                  width: 262,
                  height: 258,
                  overflow: "hidden",
                  border: "1px solid rgba(255,255,255,0.14)",
                  background: artist.artwork.dominantColor,
                }}
              >
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt="" width={262} height={258} style={{ objectFit: "cover" }} />
                ) : (
                  <div
                    style={{
                      display: "flex",
                      width: "100%",
                      height: "100%",
                      alignItems: "flex-end",
                      padding: 16,
                      color: INK,
                      fontSize: 20,
                    }}
                  >
                    {artist.name}
                  </div>
                )}
                <div
                  style={{
                    display: "flex",
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: 262,
                    height: 258,
                    background: "linear-gradient(180deg, rgba(9,9,11,0.08) 35%, rgba(9,9,11,0.58) 100%)",
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      ),
      { ...OG_SIZE, fonts },
    );
  } catch {
    return fallbackCard("Before the amps go quiet.");
  }
}

export async function bandOgImage(artist: Artist, record: BandRecord) {
  try {
    const fonts = await loadOgFonts();
    const art = await artworkDataUrl(artist.artwork.squareUrl, 1200, 630);
    const status = bandOgStatus(record);

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            position: "relative",
            background: CANVAS,
            color: INK,
            fontFamily: "Source Sans 3",
          }}
        >
          {art ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={art}
              alt=""
              width={1200}
              height={630}
              style={{ position: "absolute", top: 0, left: 0, objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                display: "flex",
                position: "absolute",
                top: 0,
                left: 0,
                width: 1200,
                height: 630,
                background: artist.artwork.dominantColor,
              }}
            />
          )}
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: 0,
              left: 0,
              width: 1200,
              height: 630,
              background:
                "linear-gradient(90deg, rgba(9,9,11,0.94) 0%, rgba(9,9,11,0.78) 44%, rgba(9,9,11,0.28) 100%)",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: 0,
              left: 0,
              width: 1200,
              height: 630,
              background: "linear-gradient(180deg, rgba(9,9,11,0.28) 0%, rgba(9,9,11,0.08) 42%, rgba(9,9,11,0.78) 100%)",
            }}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              position: "relative",
              width: "100%",
              height: "100%",
              padding: "52px 56px",
            }}
          >
            <Wordmark size={36} />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  display: "flex",
                  fontFamily: "Newsreader",
                  fontStyle: "italic",
                  fontWeight: 500,
                  fontSize: artist.name.length > 14 ? 72 : 84,
                  lineHeight: 0.95,
                  letterSpacing: -1.5,
                  color: INK,
                }}
              >
                {artist.name}
              </div>
              <div style={{ display: "flex", alignItems: "center", marginTop: 22 }}>
                {status.touring ? (
                  <div
                    style={{
                      display: "flex",
                      width: 14,
                      height: 14,
                      borderRadius: 999,
                      background: LIVE,
                      marginRight: 12,
                    }}
                  />
                ) : null}
                <div
                  style={{
                    display: "flex",
                    fontFamily: "JetBrains Mono",
                    fontSize: 22,
                    letterSpacing: 1.4,
                    color: status.touring ? INK : MUTED,
                  }}
                >
                  {status.touring ? `ON TOUR · ${status.detail}` : "QUIET"}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", fontFamily: "JetBrains Mono", fontSize: 20, color: MUTED }}>
              thelastencore.com
            </div>
          </div>
        </div>
      ),
      { ...OG_SIZE, fonts },
    );
  } catch {
    return fallbackCard(artist.name);
  }
}

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOST = "thelastencore.com";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const KEY = "e7cf0618f308618dd08ecd19d3eb0cec";

function liveBandSlugs() {
  const artists = JSON.parse(readFileSync(path.join(ROOT, "config/artists.json"), "utf8")).artists;
  return artists
    .filter(
      (artist) =>
        artist.onboardingStatus === "live" && artist.ownerSignOff?.verifiedOfficialPage === true,
    )
    .map((artist) => artist.slug);
}

export function buildIndexNowPayload() {
  const keyFile = readFileSync(path.join(ROOT, "public", `${KEY}.txt`), "utf8").trim();
  if (keyFile !== KEY) {
    throw new Error("IndexNow key file does not match the configured key");
  }

  return {
    host: HOST,
    key: KEY,
    keyLocation: `https://${HOST}/${KEY}.txt`,
    urlList: [`https://${HOST}/`, ...liveBandSlugs().map((slug) => `https://${HOST}/band/${slug}`)],
  };
}

async function main() {
  const payload = buildIndexNowPayload();
  if (process.argv.includes("--dry-run")) {
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
    return;
  }

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`IndexNow ping failed: ${response.status} ${body}`);
  }
  process.stdout.write(`IndexNow ping accepted: ${response.status}\n`);
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

import { refreshBoard } from "../src/lib/refresh";

async function main() {
  const key = process.env.TICKETMASTER_API_KEY;
  const setlistKey = process.env.SETLISTFM_API_KEY;
  if (!key) {
    console.log("TICKETMASTER_API_KEY is not set; scanning Google News RSS and official date pages only.");
  }
  if (!setlistKey) {
    console.log("SETLISTFM_API_KEY is not set; keeping verified last-played history.");
  }
  await refreshBoard({ ticketmasterKey: key ?? null, setlistKey: setlistKey ?? null });
  console.log("Wrote data/bands.json and scan-summary.md");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

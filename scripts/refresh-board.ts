import { refreshBoard } from "../src/lib/refresh";

async function main() {
  const key = process.env.TICKETMASTER_API_KEY;
  if (!key) {
    console.log("TICKETMASTER_API_KEY is not set; scanning Google News RSS and official date pages only.");
  }
  await refreshBoard({ ticketmasterKey: key ?? null });
  console.log("Wrote data/bands.json");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

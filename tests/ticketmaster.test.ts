import { describe, expect, it } from "vitest";
import { getArtistById } from "../src/lib/artists";
import { fetchTicketmasterEvents } from "../src/lib/ticketmaster";

describe("Ticketmaster attraction scanner", () => {
  it("queries Discovery by pinned attractionId and skips null acts", async () => {
    const requested: string[] = [];
    const fetchImpl: typeof fetch = async (input) => {
      requested.push(String(input));
      return new Response(JSON.stringify({ _embedded: { events: [] } }), { status: 200 });
    };

    await fetchTicketmasterEvents(getArtistById("oasis")!, "test-key", fetchImpl);
    const skipped = await fetchTicketmasterEvents(getArtistById("pink-floyd")!, "test-key", fetchImpl);

    expect(skipped).toEqual([]);
    expect(requested).toHaveLength(1);
    expect(requested[0]).toContain("attractionId=K8vZ9171fw7");
    expect(requested[0]).toContain("apikey=test-key");
    expect(requested[0]).not.toContain("keyword=");
  });
});

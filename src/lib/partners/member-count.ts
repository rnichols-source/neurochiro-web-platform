import { PARTNER_NETWORK_FALLBACK } from "./offer";

/** Live paid-member count when the database is reachable, otherwise the approved sheet number. */
export async function partnerNetworkCount(): Promise<number> {
  try {
    const { countActivePayingDoctors } = await import("@/lib/synapse/members");
    const live = await countActivePayingDoctors();
    if (live > 0) return live;
  } catch {
    // Public pages still need a number if the live count cannot load.
  }
  return PARTNER_NETWORK_FALLBACK;
}

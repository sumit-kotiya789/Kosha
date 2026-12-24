import { readSnapshot } from "@/lib/chain";
import { db } from "@/server/db";
import { readTotals } from "@/server/history";
import { respond, SHARED_CACHE } from "@/server/respond";

export async function GET() {
  return respond(async () => {
    const [vault, totals] = await Promise.all([readSnapshot(null), readTotals(db)]);
    return {
      block: vault.block,
      sharePrice: vault.sharePrice.toString(),
      totalAssets: vault.totalAssets.toString(),
      totalShares: vault.totalShares.toString(),
      lockedYield: vault.lockedYield.toString(),
      feeBps: Number(vault.feeBps),
      paused: vault.paused,
      totals,
    };
  }, SHARED_CACHE);
}

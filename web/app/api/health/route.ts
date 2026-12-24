import { eq } from "drizzle-orm";
import { CHAIN_ID } from "@/lib/chain";
import { db } from "@/server/db";
import { node } from "@/server/node";
import { SHARED_CACHE } from "@/server/respond";
import { syncState } from "@/server/schema";

export async function GET() {
  const [state, chainId, head] = await Promise.allSettled([
    db.select().from(syncState).where(eq(syncState.chainId, CHAIN_ID)),
    node.send("eth_chainId", []),
    node.getBlockNumber(),
  ]);
  const database = state.status === "fulfilled";
  const rpc = head.status === "fulfilled" && chainId.status === "fulfilled" && Number(chainId.value) === CHAIN_ID;
  const ok = database && rpc;
  const syncedBlock = database ? (state.value[0]?.lastBlock ?? null) : null;

  return Response.json(
    {
      ok,
      database,
      rpc,
      syncedBlock,
      blocksBehind: rpc && syncedBlock !== null ? Math.max(0, head.value - syncedBlock) : null,
    },
    ok ? { headers: SHARED_CACHE } : { status: 503 },
  );
}

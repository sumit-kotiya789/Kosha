import { and, eq, lte, sql } from "drizzle-orm";
import { type JsonRpcProvider, type Log, ZeroAddress } from "ethers";
import { abi } from "../lib/abi.ts";
import { CHAIN_ID, VAULT_ADDRESS, VAULT_BLOCK } from "../lib/chain.ts";
import type { Database } from "./db.ts";
import { events, syncState } from "./schema.ts";

export const CONFIRMATIONS = 20;
export const RESCAN = 500;
export const MAX_RANGES = 20;

export type ChainNode = Pick<JsonRpcProvider, "send" | "getBlockNumber" | "getLogs" | "getBlock">;

export type SyncResult = { lastBlock: number; blocksLeft: number | null };

const UNLOCKED = new Date(0);
const thisChain = eq(syncState.chainId, CHAIN_ID);

export async function syncEvents(db: Database, node: ChainNode, range: number): Promise<SyncResult> {
  await db.insert(syncState).values({ chainId: CHAIN_ID, lastBlock: VAULT_BLOCK - 1, lockedUntil: UNLOCKED }).onConflictDoNothing();

  const [lease] = await db
    .update(syncState)
    .set({ lockedUntil: sql`now() + interval '60 seconds'` })
    .where(and(thisChain, lte(syncState.lockedUntil, sql`now()`)))
    .returning();
  if (!lease) {
    const [state] = await db.select().from(syncState).where(thisChain);
    return { lastBlock: state.lastBlock, blocksLeft: null };
  }

  const ours = and(thisChain, eq(syncState.lockedUntil, lease.lockedUntil));
  let caughtUp = false;
  try {
    const [chainId, head] = await Promise.all([node.send("eth_chainId", []), node.getBlockNumber()]);
    if (Number(chainId) !== CHAIN_ID) throw new Error(`The RPC serves chain ${Number(chainId)}, not ${CHAIN_ID}`);

    const target = head - CONFIRMATIONS;
    let { lastBlock } = lease;
    let from = Math.max(VAULT_BLOCK, lastBlock + 1 - RESCAN);

    for (let done = 0; done < MAX_RANGES && from <= target; done++) {
      const to = Math.min(from + range - 1, target);
      const logs = await node.getLogs({ address: VAULT_ADDRESS, fromBlock: from, toBlock: to });
      const rows = await toRows(node, logs);
      lastBlock = Math.max(lastBlock, to);

      await db.transaction(async (tx) => {
        if (rows.length > 0) await tx.insert(events).values(rows).onConflictDoNothing();
        const [saved] = await tx.update(syncState).set({ lastBlock }).where(ours).returning();
        if (!saved) throw new Error("The lock expired and another sync took over");
      });
      from = to + 1;
    }

    const blocksLeft = Math.max(0, target - lastBlock);
    caughtUp = blocksLeft === 0;
    return { lastBlock, blocksLeft };
  } finally {
    await db
      .update(syncState)
      .set({ lockedUntil: caughtUp ? sql`now() + interval '10 seconds'` : UNLOCKED })
      .where(ours);
  }
}

async function toRows(node: ChainNode, logs: Log[]) {
  const parsed = logs.flatMap((log) => {
    const event = abi.parseLog(log);
    if (!event) return [];
    const mintOrBurn = event.name === "Transfer" && (event.args.from === ZeroAddress || event.args.to === ZeroAddress);
    return mintOrBurn ? [] : [{ log, event }];
  });

  const times = new Map<number, Date>();
  for (const { log } of parsed) {
    if (times.has(log.blockNumber)) continue;
    const block = await node.getBlock(log.blockNumber);
    if (!block) throw new Error(`The RPC does not have block ${log.blockNumber} yet`);
    times.set(log.blockNumber, new Date(block.timestamp * 1000));
  }

  return parsed.map(({ log, event }) => {
    const { inputs } = event.fragment;
    const addresses = inputs.flatMap((input, i) => (input.type === "address" ? [event.args[i] as string] : []));
    return {
      chainId: CHAIN_ID,
      txHash: log.transactionHash,
      logIndex: log.index,
      blockNumber: log.blockNumber,
      blockTime: times.get(log.blockNumber)!,
      name: event.name,
      wallets: [...new Set(addresses)],
      args: Object.fromEntries(inputs.map((input, i) => [input.name, String(event.args[i])])),
    };
  });
}

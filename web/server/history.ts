import { and, arrayContains, desc, eq, sql } from "drizzle-orm";
import { CHAIN_ID } from "../lib/chain.ts";
import type { Cursor, HistoryEntry, HistoryPage, Totals } from "../lib/history.ts";
import type { Database } from "./db.ts";
import { events, syncState } from "./schema.ts";

export async function readHistory(db: Database, wallet: string | null, before: Cursor | null, limit = 50): Promise<HistoryPage> {
  const [rows, [state]] = await Promise.all([
    db
      .select()
      .from(events)
      .where(
        and(
          eq(events.chainId, CHAIN_ID),
          wallet ? arrayContains(events.wallets, [wallet]) : undefined,
          before ? sql`(${events.blockNumber}, ${events.logIndex}) < (${before.block}, ${before.logIndex})` : undefined,
        ),
      )
      .orderBy(desc(events.blockNumber), desc(events.logIndex))
      .limit(limit + 1),
    db.select().from(syncState).where(eq(syncState.chainId, CHAIN_ID)),
  ]);

  const entries = rows.slice(0, limit).map(
    (row): HistoryEntry => ({
      txHash: row.txHash,
      logIndex: row.logIndex,
      block: row.blockNumber,
      time: row.blockTime.toISOString(),
      name: row.name,
      args: row.args,
    }),
  );
  const last = entries.at(-1);
  return {
    entries,
    older: rows.length > limit && last ? `${last.block}-${last.logIndex}` : null,
    syncedBlock: state?.lastBlock ?? null,
  };
}

export async function readTotals(db: Database): Promise<Totals> {
  const amount = sql<string>`coalesce(sum(coalesce(${events.args}->>'assets', ${events.args}->>'amount')::numeric), 0)::text`;
  const rows = await db
    .select({ name: events.name, count: sql<number>`count(*)::int`, amount })
    .from(events)
    .where(eq(events.chainId, CHAIN_ID))
    .groupBy(events.name);

  const total = (name: string) => {
    const row = rows.find((item) => item.name === name);
    return { count: row?.count ?? 0, amount: row?.amount ?? "0" };
  };
  return { deposited: total("Deposit"), withdrawn: total("Withdraw"), yieldAdded: total("YieldDistributed"), feesPaid: total("FeePaid") };
}

import { bigint, index, integer, jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

export const events = pgTable(
  "events",
  {
    chainId: integer("chain_id").notNull(),
    txHash: text("tx_hash").notNull(),
    logIndex: integer("log_index").notNull(),
    blockNumber: bigint("block_number", { mode: "number" }).notNull(),
    blockTime: timestamp("block_time", { withTimezone: true }).notNull(),
    name: text("name").notNull(),
    wallets: text("wallets").array().notNull(),
    args: jsonb("args").$type<Record<string, string>>().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.chainId, table.txHash, table.logIndex] }),
    index("events_newest").on(table.chainId, table.blockNumber, table.logIndex),
    index("events_wallets").using("gin", table.wallets),
  ],
);

export const syncState = pgTable("sync_state", {
  chainId: integer("chain_id").primaryKey(),
  lastBlock: bigint("last_block", { mode: "number" }).notNull(),
  lockedUntil: timestamp("locked_until", { precision: 3, withTimezone: true }).notNull(),
});

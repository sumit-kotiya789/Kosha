import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { getAddress, type Log, toBeHex, ZeroAddress } from "ethers";
import { abi } from "../lib/abi.ts";
import { VAULT_ADDRESS, VAULT_BLOCK } from "../lib/chain.ts";
import { readHistory, readTotals } from "../server/history.ts";
import { type ChainNode, CONFIRMATIONS, MAX_RANGES, syncEvents } from "../server/indexer.ts";
import { events, syncState } from "../server/schema.ts";

const [ASHA, RAVI, FEES] = [1, 2, 3].map((n) => getAddress(toBeHex(n, 20)));
const TOKEN = 10n ** 18n;
const SHARE = 10n ** 24n;
const RANGE = 1_000;

const db = drizzle(new PGlite());
await migrate(db, { migrationsFolder: "drizzle" });

beforeEach(async () => {
  await db.delete(events);
  await db.delete(syncState);
});

function log(name: string, values: unknown[], blockNumber: number, index = 0): Log {
  const { topics, data } = abi.encodeEventLog(name, values);
  return { address: VAULT_ADDRESS, topics, data, blockNumber, index, transactionHash: toBeHex(blockNumber, 32) } as unknown as Log;
}

const deposit = (owner: string, amount: bigint, block: number, index = 0) =>
  log("Deposit", [owner, owner, amount * TOKEN, amount * SHARE], block, index);

function fakeNode(head: number, logs: Log[], chainId = 56) {
  const calls: [number, number][] = [];
  const node = {
    head,
    logs,
    calls,
    send: async () => `0x${chainId.toString(16)}`,
    getBlockNumber: async () => node.head,
    getLogs: async ({ fromBlock, toBlock }: { fromBlock: number; toBlock: number }) => {
      calls.push([fromBlock, toBlock]);
      return node.logs.filter((item) => item.blockNumber >= fromBlock && item.blockNumber <= toBlock);
    },
    getBlock: async (number: number) => ({ timestamp: 1_800_000_000 + number - VAULT_BLOCK }),
  };
  return node;
}

const sync = (node: ReturnType<typeof fakeNode>) => syncEvents(db, node as unknown as ChainNode, RANGE);
const unlock = () => db.update(syncState).set({ lockedUntil: new Date(0) });
const savedBlock = async () => (await db.select().from(syncState))[0].lastBlock;

test("reads from the deployment block and stays behind the newest block", async () => {
  const head = VAULT_BLOCK + 1_500;
  const node = fakeNode(head, [deposit(ASHA, 100n, VAULT_BLOCK + 10), deposit(RAVI, 5n, head - CONFIRMATIONS + 1)]);

  assert.deepEqual(await sync(node), { lastBlock: head - CONFIRMATIONS, blocksLeft: 0 });
  assert.deepEqual(node.calls, [
    [VAULT_BLOCK, VAULT_BLOCK + 999],
    [VAULT_BLOCK + 1_000, head - CONFIRMATIONS],
  ]);
  const [row, ...others] = await db.select().from(events);
  assert.equal(others.length, 0);
  assert.equal(row.args.assets, (100n * TOKEN).toString());
  assert.equal(row.blockTime.getTime(), 1_800_000_010_000);
});

test("ignores mints, burns and events it does not know", async () => {
  const unknown = { ...deposit(ASHA, 1n, VAULT_BLOCK + 3), topics: [toBeHex(1, 32)] } as unknown as Log;
  const node = fakeNode(VAULT_BLOCK + 100, [
    log("Transfer", [ZeroAddress, ASHA, SHARE], VAULT_BLOCK + 1),
    log("Transfer", [ASHA, ZeroAddress, SHARE], VAULT_BLOCK + 2),
    unknown,
    log("Transfer", [ASHA, RAVI, SHARE], VAULT_BLOCK + 4),
  ]);
  await sync(node);

  const rows = await db.select().from(events);
  assert.deepEqual(rows.map((row) => row.wallets), [[ASHA, RAVI]]);
});

test("never saves an event twice", async () => {
  const node = fakeNode(VAULT_BLOCK + 300, [deposit(ASHA, 100n, VAULT_BLOCK + 10, 0), deposit(ASHA, 100n, VAULT_BLOCK + 10, 1)]);
  for (let run = 0; run < 3; run++) {
    await sync(node);
    await unlock();
  }
  assert.equal(node.calls.length, 3);
  assert.equal((await db.select().from(events)).length, 2);
});

test("finds an event that a lagging node left out the first time", async () => {
  const node = fakeNode(VAULT_BLOCK + 2_000, []);
  await sync(node);
  await unlock();

  node.logs = [deposit(ASHA, 100n, VAULT_BLOCK + 1_900)];
  node.head += 50;
  await sync(node);
  assert.equal((await db.select().from(events)).length, 1);
});

test("keeps its progress when the RPC fails, then continues", async () => {
  const node = fakeNode(VAULT_BLOCK + 2_500, [deposit(ASHA, 1n, VAULT_BLOCK + 5), deposit(ASHA, 2n, VAULT_BLOCK + 2_100)]);
  const { getLogs } = node;
  node.getLogs = async (filter) => {
    if (filter.fromBlock === VAULT_BLOCK + 2_000) throw new Error("limit exceeded");
    return getLogs(filter);
  };

  await assert.rejects(sync(node), /limit exceeded/);
  assert.equal(await savedBlock(), VAULT_BLOCK + 1_999);
  assert.equal((await db.select().from(events)).length, 1);

  node.getLogs = getLogs;
  assert.equal((await sync(node)).blocksLeft, 0);
  assert.equal((await db.select().from(events)).length, 2);
});

test("saves events and the block number together or not at all", async () => {
  const node = fakeNode(VAULT_BLOCK + 100, [deposit(ASHA, 100n, VAULT_BLOCK + 10)]);
  const { getLogs } = node;
  node.getLogs = async (filter) => {
    await db.update(syncState).set({ lockedUntil: new Date(Date.now() + 120_000) });
    return getLogs(filter);
  };

  await assert.rejects(sync(node), /another sync took over/);
  assert.equal((await db.select().from(events)).length, 0);
  assert.equal(await savedBlock(), VAULT_BLOCK - 1);
});

test("lets only one sync run at a time", async () => {
  const node = fakeNode(VAULT_BLOCK + 100, [deposit(ASHA, 100n, VAULT_BLOCK + 10)]);
  const results = await Promise.all([sync(node), sync(node), sync(node)]);

  assert.equal(results.filter((result) => result.blocksLeft === null).length, 2);
  assert.equal(node.calls.length, 1);
});

test("caps the work of one request", async () => {
  const head = VAULT_BLOCK + 30 * RANGE;
  const node = fakeNode(head, []);
  const { lastBlock, blocksLeft } = await sync(node);

  assert.equal(node.calls.length, MAX_RANGES);
  assert.equal(lastBlock, VAULT_BLOCK + MAX_RANGES * RANGE - 1);
  assert.equal(blocksLeft, head - CONFIRMATIONS - lastBlock);
  assert.equal((await sync(node)).blocksLeft, 0);
});

test("refuses an RPC of another chain", async () => {
  await assert.rejects(sync(fakeNode(VAULT_BLOCK + 100, [], 97)), /serves chain 97/);
  assert.equal(await savedBlock(), VAULT_BLOCK - 1);
});

test("returns the history of one wallet, newest first, in pages", async () => {
  const node = fakeNode(VAULT_BLOCK + 500, [
    deposit(ASHA, 1n, VAULT_BLOCK + 1),
    deposit(RAVI, 2n, VAULT_BLOCK + 2),
    log("Withdraw", [ASHA, ASHA, ASHA, 3n * TOKEN, 3n * SHARE], VAULT_BLOCK + 3, 4),
    log("FeePaid", [FEES, 7n], VAULT_BLOCK + 3, 5),
    log("Transfer", [RAVI, ASHA, SHARE], VAULT_BLOCK + 4),
    log("Paused", [RAVI], VAULT_BLOCK + 5),
  ]);
  await sync(node);

  const first = await readHistory(db, ASHA, null, 2);
  assert.deepEqual(first.entries.map((entry) => entry.name), ["Transfer", "Withdraw"]);
  assert.equal(first.older, `${VAULT_BLOCK + 3}-4`);

  const second = await readHistory(db, ASHA, { block: VAULT_BLOCK + 3, logIndex: 4 }, 2);
  assert.deepEqual(second.entries.map((entry) => entry.name), ["Deposit"]);
  assert.equal(second.older, null);

  const everyone = await readHistory(db, null, null);
  assert.equal(everyone.entries.length, 6);
  assert.equal(everyone.syncedBlock, VAULT_BLOCK + 480);
});

test("adds up totals without losing a digit", async () => {
  assert.deepEqual((await readTotals(db)).deposited, { count: 0, amount: "0" });
  const odd = 99_999_999n * TOKEN + 1n;
  const node = fakeNode(VAULT_BLOCK + 100, [
    log("Deposit", [ASHA, ASHA, odd, SHARE], VAULT_BLOCK + 1),
    log("Deposit", [ASHA, ASHA, odd, SHARE], VAULT_BLOCK + 2),
    log("YieldDistributed", [RAVI, 10n * TOKEN, 10n * TOKEN, 0n], VAULT_BLOCK + 3),
  ]);
  await sync(node);

  const totals = await readTotals(db);
  assert.deepEqual(totals.deposited, { count: 2, amount: "199999998000000000000000002" });
  assert.deepEqual(totals.yieldAdded, { count: 1, amount: (10n * TOKEN).toString() });
});

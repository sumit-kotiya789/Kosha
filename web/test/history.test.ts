import assert from "node:assert/strict";
import { test } from "node:test";
import { abi } from "../lib/abi.ts";
import { describeEntry, mergeEntries, parseCursor, parseWallet } from "../lib/history.ts";

test("accepts only real wallet addresses", () => {
  const address = "0x317a44b41863F2D5a2894236Bf207E072078cF10";
  assert.equal(parseWallet(address), address);
  assert.equal(parseWallet(address.toLowerCase()), address);
  for (const text of ["", "0x", "0x123", address.slice(2), address.replace("F2D5", "f2D5"), `${address}'--`, "XE7338O073KYGTWWZN0F2WZ0R8PX5ZPPZS"]) {
    assert.equal(parseWallet(text), null, text);
  }
});

test("accepts only a block and a log index as cursor", () => {
  assert.deepEqual(parseCursor("141186705-12"), { block: 141186705, logIndex: 12 });
  for (const text of ["", "5", "-1-2", "1-2-3", "1e9-1", "1-9999999999", "1 or 1=1"]) assert.equal(parseCursor(text), null, text);
});

test("describes every event that the indexer saves", () => {
  const names: string[] = [];
  abi.forEachEvent((event) => {
    names.push(event.name);
    const args = Object.fromEntries(event.inputs.map((input) => [input.name, input.type === "address" ? "0x317a44b41863F2D5a2894236Bf207E072078cF10" : "10"]));
    const { title, detail } = describeEntry({ txHash: "", logIndex: 0, block: 0, time: "", name: event.name, args });
    assert.ok(detail, event.name);
    assert.doesNotMatch(`${title} ${detail}`, /undefined|NaN/);
  });
  assert.equal(names.length, 9);
});

test("merges pages without repeating an entry", () => {
  const entry = (block: number, logIndex: number) => ({ txHash: `0x${block}`, logIndex, block, time: "", name: "Paused", args: {} });
  const merged = mergeEntries([entry(5, 1), entry(3, 0)], [entry(9, 0), entry(5, 2), entry(5, 1)]);
  assert.deepEqual(merged.map((item) => [item.block, item.logIndex]), [[9, 0], [5, 2], [5, 1], [3, 0]]);
});

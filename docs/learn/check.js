const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { join } = require("node:path");

require("./architecture.js");
require("./vault-model.js");

const root = join(__dirname, "..", "..");
const { nodes, edges, flows, phases } = globalThis.KOSHA_MAP;
const { parseAmount, formatAmount, quote, MAX_FEE_BPS } = globalThis.KOSHA_MODEL;

const STATUSES = ["pending", "building", "done"];
const idSet = (items) => {
  const ids = new Set(items.map((item) => item.id));
  assert.equal(ids.size, items.length, "duplicate id");
  return ids;
};
const HINGLISH = /\b(hai|hain|nahi|kya|kyun|aur|mein|par|ke|ki|ka|se|ko)\b/i;
const checkEnglish = (where, texts) => {
  for (const text of texts) {
    assert.ok(text, `${where}: empty English field`);
    assert.ok(!HINGLISH.test(text), `${where}: Hinglish in the English text: ${text}`);
  }
};
const nodeIds = idSet(nodes);
const edgeIds = idSet(edges);
idSet(flows);

for (const node of nodes) {
  const required = [node.name, node.kya, node.kyun, node.tech.used, node.tech.why, node.tech.rejected, node.q, node.a];
  assert.ok(required.every(Boolean), `${node.id}: empty field`);
  const { en } = node;
  checkEnglish(node.id, [en.what, en.why, en.tech.used, en.tech.why, en.tech.rejected, en.q, en.a]);
  assert.ok(STATUSES.includes(node.status), `${node.id}: bad status`);
  assert.ok(phases.some((phase) => phase.n === node.phase), `${node.id}: bad phase`);
  if (node.status === "done") assert.ok(node.files.length > 0, `${node.id}: done but lists no files`);
  for (const file of node.files) assert.ok(existsSync(join(root, file)), `${node.id}: missing file ${file}`);
}
for (const edge of edges) {
  assert.ok(nodeIds.has(edge.from) && nodeIds.has(edge.to), `${edge.id}: unknown node`);
  assert.ok(edge.label, `${edge.id}: no label`);
}
for (const flow of flows) {
  flow.steps.forEach((step, index) => {
    const where = `${flow.id} step ${index + 1}`;
    assert.ok(step.call && step.text && step.state.length, `${where}: empty field`);
    assert.equal(step.en.state.length, step.state.length, `${where}: English state differs`);
    checkEnglish(where, [step.en.text, ...step.en.state]);
    for (const id of step.nodes) assert.ok(nodeIds.has(id), `${where}: unknown node ${id}`);
    for (const id of step.edges) {
      assert.ok(edgeIds.has(id), `${where}: unknown edge ${id}`);
      const edge = edges.find((item) => item.id === id);
      assert.ok(step.nodes.includes(edge.from) && step.nodes.includes(edge.to), `${where}: ${id} joins an inactive box`);
    }
  });
}
phases.forEach((phase, index) => {
  assert.equal(phase.n, index);
  assert.ok(STATUSES.includes(phase.status), `phase ${index}: bad status`);
  assert.equal(phase.en.built.length, phase.built.length, `phase ${index}: English list differs`);
  assert.equal(phase.en.tech.length, phase.tech.length, `phase ${index}: English list differs`);
  checkEnglish(`phase ${index}`, [phase.en.title, ...phase.en.built, ...phase.en.tech]);
});

const d = (text) => parseAmount(text);
const asha = quote({ deposit: d("100"), yieldAmount: d("10"), feeBps: 10n });
assert.equal(asha.shares, d("100"));
assert.equal(asha.price, d("1.1"));
assert.equal(asha.fee, d("0.11"));
assert.equal(asha.payout, d("109.89"));

const onePercent = quote({ deposit: d("250"), yieldAmount: d("7.5"), feeBps: 100n });
assert.equal(onePercent.price, d("1.03"));
assert.equal(onePercent.payout, d("254.925"));

const noYield = quote({ deposit: d("1000"), yieldAmount: 0n, feeBps: 50n });
assert.equal(noYield.price, d("1"));
assert.equal(noYield.payout, d("995"));

const noFee = quote({ deposit: d("100"), yieldAmount: d("10"), feeBps: 0n });
assert.equal(noFee.payout, d("110"));

assert.equal(quote({ deposit: 1n, yieldAmount: 0n, feeBps: 1n }).fee, 1n);
assert.throws(() => quote({ deposit: 0n, yieldAmount: 0n, feeBps: 0n }), RangeError);
assert.throws(() => quote({ deposit: 1n, yieldAmount: 0n, feeBps: MAX_FEE_BPS + 1n }), RangeError);

for (const bad of ["", "-1", "1e3", "abc", "1.", "0.0000000000000000001"]) assert.equal(parseAmount(bad), null, bad);
assert.equal(parseAmount("0.000000000000000001"), 1n);
assert.equal(formatAmount(d("1234567.89999")), "1,234,567.8999");
assert.equal(formatAmount(d("999")), "999.0000");

console.log(`ok: ${nodes.length} nodes, ${edges.length} edges, ${flows.length} flows, ${phases.length} phases, maths checks passed`);

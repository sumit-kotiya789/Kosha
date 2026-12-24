import assert from "node:assert/strict";
import { test } from "node:test";
import { formatAmount, formatDeduction, formatPercent, formatPrice, formatWait, parseAmount, withSlippage } from "../lib/format.ts";

const UNIT = 10n ** 18n;

test("parses decimal text into exact base units", () => {
  assert.equal(parseAmount("100", 18), 100n * UNIT);
  assert.equal(parseAmount(" 0.000000000000000001 ", 18), 1n);
  assert.equal(parseAmount("0.10", 2), 10n);
  assert.equal(parseAmount("9007199254740993", 18), 9007199254740993n * UNIT);
});

test("refuses text that is not a plain amount", () => {
  for (const text of ["", "-1", "1e3", "1,000", "1.", ".5", "abc", "0.0000000000000000001"]) {
    assert.equal(parseAmount(text, 18), null, text);
  }
});

test("formats by cutting digits, never rounding up", () => {
  assert.equal(formatAmount(98_901n * 10n ** 15n, 18), "98.901");
  assert.equal(formatAmount(1_234_567_899_99n * 10n ** 13n, 18), "1,234,567.8999");
  assert.equal(formatAmount(100n * 10n ** 24n, 24), "100.00");
  assert.equal(formatAmount(0n, 18), "0.00");
  assert.equal(formatAmount(1n, 18), "<0.0001");
});

test("rounds the share price to the nearest sixth digit", () => {
  assert.equal(formatPrice(1_049_999_999_999_999_999n), "1.05");
  assert.equal(formatPrice(UNIT), "1.00");
  assert.equal(formatPrice(1_000_000_400_000_000_000n), "1.00");
});

test("shows a minus sign only when something is taken", () => {
  assert.equal(formatDeduction(UNIT), "−1.00 dUSDT");
  assert.equal(formatDeduction(0n), "0.00 dUSDT");
});

test("formats fees and waiting time", () => {
  assert.equal(formatPercent(10n), "0.10%");
  assert.equal(formatPercent(100n), "1.00%");
  assert.equal(formatWait(5), "1 min");
  assert.equal(formatWait(86_400), "24 h 0 min");
});

test("accepts at most 0.5% less than the quote", () => {
  assert.equal(withSlippage(1_000n), 995n);
  assert.equal(withSlippage(1n), 0n);
});

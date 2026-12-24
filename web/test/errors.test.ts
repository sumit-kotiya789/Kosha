import assert from "node:assert/strict";
import { test } from "node:test";
import { makeError } from "ethers";
import { abi } from "../lib/abi.ts";
import { explainError, isRejection } from "../lib/errors.ts";

const revert = (name: string, args: unknown[] = []) =>
  makeError("execution reverted", "CALL_EXCEPTION", {
    action: "estimateGas",
    data: abi.encodeErrorResult(name, args),
    reason: null,
    transaction: { to: null, data: "0x" },
    invocation: null,
    revert: null,
  });

test("every contract error has a readable message", () => {
  const zero = "0x0000000000000000000000000000000000000000";
  const sample: Record<string, unknown> = { uint256: 100n, address: zero, bytes32: `0x${"00".repeat(32)}` };
  abi.forEachError((fragment) => {
    const message = explainError(revert(fragment.name, fragment.inputs.map((input) => sample[input.type])));
    assert.ok(message.length > 10 && !message.includes(fragment.name), fragment.name);
  });
  assert.match(explainError(revert("FeeTooHigh", [101n, 100n])), /1\.00%/);
});

test("tells a rejection apart from a failure", () => {
  assert.equal(isRejection({ code: 4001 }), true);
  assert.equal(isRejection(revert("NoShares")), false);
  assert.match(explainError({ code: 4001 }), /rejected/);
  assert.match(explainError({ code: -32002 }), /already has a request/);
});

test("explains missing gas and a node that is down", () => {
  assert.match(explainError(new Error("insufficient funds for gas * price + value")), /BNB/);
  assert.match(explainError(new TypeError("Failed to fetch")), /did not answer/);
  assert.match(explainError("anything else"), /could not be prepared/);
});

import { isError, type Result } from "ethers";
import { abi } from "./abi.ts";
import { formatPercent } from "./format.ts";

const REVERTS: Record<string, (args: Result) => string> = {
  ClaimTooEarly: ([at]) => `You already claimed. You can claim again after ${new Date(Number(at) * 1000).toLocaleString()}.`,
  ERC20ExceededCap: () => "The token reached its maximum supply, so nothing more can be claimed.",
  ERC20InsufficientBalance: () => "Your dUSDT balance is too low for this amount.",
  ERC20InsufficientAllowance: () => "The vault is not approved for this amount yet. Wait a few seconds and try again.",
  ERC4626ExceededMaxDeposit: () => "Deposits are paused right now. Withdrawals still work.",
  ERC4626ExceededMaxRedeem: () => "That is more shares than you hold.",
  AccessControlUnauthorizedAccount: () => "This wallet does not have the role needed for that action.",
  EnforcedPause: () => "Deposits are paused right now. Withdrawals still work.",
  ExpectedPause: () => "Deposits are already open.",
  ZeroAddress: () => "Enter an address other than zero.",
  ZeroAmount: () => "Enter an amount above zero.",
  NoShares: () => "Nobody holds shares yet. Make a deposit before adding yield.",
  FeeTooHigh: ([, max]) => `The fee can never be above ${formatPercent(max)}.`,
  SlippageExceeded: () => "The share price moved while you were signing. Check the new quote and try again.",
};

export function isRejection(error: unknown): boolean {
  return isError(error, "ACTION_REJECTED") || walletCode(error) === 4001;
}

export function walletCode(error: unknown): unknown {
  return (error as { code?: unknown } | null)?.code;
}

export function explainError(error: unknown): string {
  if (isRejection(error)) return "You rejected the request in your wallet. Nothing was sent.";
  if (walletCode(error) === -32002) return "Your wallet already has a request open. Finish it there first.";

  if (isError(error, "CALL_EXCEPTION") && error.data && error.data !== "0x") {
    const revert = abi.parseError(error.data);
    if (revert) return REVERTS[revert.name]?.(revert.args) ?? `The contract refused this: ${revert.name}.`;
  }
  const text = error instanceof Error ? error.message : "";
  if (isError(error, "INSUFFICIENT_FUNDS") || /insufficient funds/i.test(text)) {
    return "This wallet does not have enough BNB to pay for gas.";
  }
  if (isError(error, "NETWORK_ERROR") || isError(error, "TIMEOUT") || isError(error, "SERVER_ERROR") || /failed to fetch/i.test(text)) {
    return "The BNB Smart Chain node did not answer. Try again in a moment.";
  }
  return "The transaction could not be prepared. Check your wallet and try again.";
}

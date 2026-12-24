import { getAddress, isAddress } from "ethers";
import { formatPercent, formatShares, formatTokens, shortAddress } from "./format.ts";

export type Cursor = { block: number; logIndex: number };

export type HistoryEntry = { txHash: string; logIndex: number; block: number; time: string; name: string; args: Record<string, string> };

export type HistoryPage = { entries: HistoryEntry[]; older: string | null; syncedBlock: number | null };

export type Total = { count: number; amount: string };
export type Totals = { deposited: Total; withdrawn: Total; yieldAdded: Total; feesPaid: Total };

export function parseWallet(text: string): string | null {
  return /^0x/i.test(text) && isAddress(text) ? getAddress(text) : null;
}

export function parseCursor(text: string): Cursor | null {
  const match = /^(\d{1,12})-(\d{1,9})$/.exec(text);
  return match && { block: Number(match[1]), logIndex: Number(match[2]) };
}

export type Description = { title: string; detail: string; tokens?: string; shares?: string };

export function describeEntry({ name, args }: HistoryEntry): Description {
  switch (name) {
    case "Deposit":
      return { title: "Deposit", detail: shortAddress(args.owner), tokens: formatTokens(BigInt(args.assets)), shares: formatShares(BigInt(args.shares)) };
    case "Withdraw":
      return { title: "Redeem", detail: shortAddress(args.owner), tokens: formatTokens(BigInt(args.assets)), shares: formatShares(BigInt(args.shares)) };
    case "Transfer":
      return { title: "Shares sent", detail: `${shortAddress(args.from)} to ${shortAddress(args.to)}`, shares: formatShares(BigInt(args.value)) };
    case "YieldDistributed":
      return { title: "Yield added", detail: "Unlocks over 24 hours", tokens: formatTokens(BigInt(args.amount)) };
    case "FeePaid":
      return { title: "Withdrawal fee", detail: `Paid to ${shortAddress(args.recipient)}`, tokens: formatTokens(BigInt(args.amount)) };
    case "FeeUpdated":
      return { title: "Fee changed", detail: `${formatPercent(BigInt(args.oldBps))} to ${formatPercent(BigInt(args.newBps))}` };
    case "FeeRecipientUpdated":
      return { title: "Fee recipient changed", detail: `${shortAddress(args.oldRecipient)} to ${shortAddress(args.newRecipient)}` };
    case "Paused":
      return { title: "Deposits paused", detail: `By ${shortAddress(args.account)}` };
    case "Unpaused":
      return { title: "Deposits opened", detail: `By ${shortAddress(args.account)}` };
    default:
      return { title: name, detail: "" };
  }
}

export function mergeEntries(current: HistoryEntry[], added: HistoryEntry[]): HistoryEntry[] {
  const byKey = new Map([...current, ...added].map((entry) => [`${entry.txHash}-${entry.logIndex}`, entry]));
  return [...byKey.values()].sort((a, b) => b.block - a.block || b.logIndex - a.logIndex);
}

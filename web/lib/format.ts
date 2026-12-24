import { formatUnits, parseUnits } from "ethers";

export const TOKEN_DECIMALS = 18;
export const SHARE_DECIMALS = 24;

const SLIPPAGE_BPS = 50n;

export function parseAmount(text: string, decimals: number): bigint | null {
  const match = /^\d+(?:\.(\d+))?$/.exec(text.trim());
  if (!match || (match[1]?.length ?? 0) > decimals) return null;
  return parseUnits(text.trim(), decimals);
}

export function formatAmount(value: bigint, decimals: number, digits = 4): string {
  const [whole, fraction = ""] = formatUnits(value, decimals).split(".");
  const shown = fraction.slice(0, digits).replace(/0+$/, "");
  if (value > 0n && whole === "0" && shown === "") return `<0.${"1".padStart(digits, "0")}`;
  return `${BigInt(whole).toLocaleString("en-US")}.${shown.padEnd(2, "0")}`;
}

export const formatTokens = (value: bigint) => `${formatAmount(value, TOKEN_DECIMALS)} dUSDT`;
export const formatShares = (value: bigint) => `${formatAmount(value, SHARE_DECIMALS)} KVS`;

export const formatDeduction = (value: bigint) => (value > 0n ? `−${formatTokens(value)}` : formatTokens(value));

const HALF_OF_LAST_PRICE_DIGIT = 5n * 10n ** 11n;
export const formatPrice = (value: bigint) => formatAmount(value + HALF_OF_LAST_PRICE_DIGIT, TOKEN_DECIMALS, 6);

export const formatPercent = (bps: bigint) => `${bps / 100n}.${(bps % 100n).toString().padStart(2, "0")}%`;

export const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;

export function formatWait(seconds: number): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export const withSlippage = (quoted: bigint) => (quoted * (10_000n - SLIPPAGE_BPS)) / 10_000n;

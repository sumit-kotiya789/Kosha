import { Contract, FetchRequest, id, JsonRpcProvider } from "ethers";
import deployments from "../../deployments.json" with { type: "json" };
import { abi } from "./abi.ts";
import { SHARE_DECIMALS } from "./format.ts";

export const CHAIN_ID = 56;
export const EXPLORER_URL = "https://bscscan.com";
export const PUBLIC_RPC_URL = "https://bsc-dataseed.bnbchain.org";
export const TOKEN_ADDRESS = deployments[CHAIN_ID].dUSDT.address;
export const VAULT_ADDRESS = deployments[CHAIN_ID].vault.address;
export const VAULT_BLOCK = deployments[CHAIN_ID].vault.block;

const request = new FetchRequest(process.env.NEXT_PUBLIC_BSC_RPC_URL || PUBLIC_RPC_URL);
request.timeout = 15_000;

export const provider = new JsonRpcProvider(request, CHAIN_ID, { staticNetwork: true });
const token = new Contract(TOKEN_ADDRESS, abi, provider);
const vault = new Contract(VAULT_ADDRESS, abi, provider);

export const UNLOCK_SECONDS = 24 * 60 * 60;

const ONE_SHARE = 10n ** BigInt(SHARE_DECIMALS);

export type Position = {
  address: string;
  bnb: bigint;
  tokens: bigint;
  allowance: bigint;
  nextClaimAt: bigint;
  shares: bigint;
  gross: bigint;
  net: bigint;
  roles: { yield: boolean; fee: boolean; pauser: boolean };
};

export type Snapshot = {
  block: number;
  time: number;
  sharePrice: bigint;
  totalAssets: bigint;
  totalShares: bigint;
  lockedYield: bigint;
  unlockEndsAt: bigint;
  feeBps: bigint;
  feeRecipient: string;
  paused: boolean;
  position: Position | null;
};

export async function readSnapshot(account: string | null): Promise<Snapshot> {
  const [block, sharePrice, totalAssets, totalShares, lockedYield, unlockEndsAt, feeBps, feeRecipient, paused, position] =
    await Promise.all([
      provider.getBlock("latest"),
      vault.convertToAssets(ONE_SHARE),
      vault.totalAssets(),
      vault.totalSupply(),
      vault.lockedYield(),
      vault.unlockEndsAt(),
      vault.feeBps(),
      vault.feeRecipient(),
      vault.paused(),
      account ? readPosition(account) : null,
    ]);
  if (!block) throw new Error("The node returned no block");

  return {
    block: block.number,
    time: block.timestamp,
    sharePrice,
    totalAssets,
    totalShares,
    lockedYield,
    unlockEndsAt,
    feeBps,
    feeRecipient,
    paused,
    position,
  };
}

async function readPosition(address: string): Promise<Position> {
  const [bnb, tokens, allowance, nextClaimAt, shares, canAddYield, canSetFee, canPause] = await Promise.all([
    provider.getBalance(address),
    token.balanceOf(address),
    token.allowance(address, VAULT_ADDRESS),
    token.nextClaimAt(address),
    vault.balanceOf(address),
    vault.hasRole(id("YIELD_ROLE"), address),
    vault.hasRole(id("FEE_ROLE"), address),
    vault.hasRole(id("PAUSER_ROLE"), address),
  ]);
  const { gross, net } = await quoteRedeem(shares);
  const roles = { yield: canAddYield, fee: canSetFee, pauser: canPause };
  return { address, bnb, tokens, allowance, nextClaimAt, shares, gross, net, roles };
}

export async function quoteDeposit(assets: bigint): Promise<bigint> {
  return vault.previewDeposit(assets);
}

export async function quoteRedeem(shares: bigint): Promise<{ gross: bigint; net: bigint }> {
  const [gross, net] = await Promise.all([vault.convertToAssets(shares), vault.previewRedeem(shares)]);
  return { gross, net };
}

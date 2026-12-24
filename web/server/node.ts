import { FetchRequest, JsonRpcProvider } from "ethers";
import { CHAIN_ID } from "../lib/chain.ts";

const request = new FetchRequest(process.env.BSC_RPC_URL || "https://bsc.api.pocket.network");
request.timeout = 15_000;

export const node = new JsonRpcProvider(request, CHAIN_ID, { staticNetwork: true });

export const LOG_RANGE = Number(process.env.BSC_LOG_RANGE) || 500;

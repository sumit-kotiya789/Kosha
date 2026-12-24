"use client";

import { BrowserProvider, Contract } from "ethers";
import { useState } from "react";
import { abi } from "./abi";
import { CHAIN_ID, provider as reader } from "./chain";
import { explainError, isRejection } from "./errors";
import { sleep, useVault } from "./vault";
import { useWallet } from "./wallet";

export type TxState =
  | { step: "idle" }
  | { step: "checking" | "signing"; label: string }
  | { step: "pending" | "done"; label: string; hash: string }
  | { step: "rejected" | "failed"; label: string; message: string; hash?: string };

type Call = { label: string; to: string; method: string; args?: unknown[] };

async function waitForReceipt(hash: string) {
  for (let tries = 0; tries < 60; tries++) {
    const receipt = await reader.getTransactionReceipt(hash).catch(() => null);
    if (receipt) return receipt;
    await sleep(2_000);
  }
  return null;
}

export function useTransaction() {
  const { account, provider } = useWallet();
  const { refresh } = useVault();
  const [state, setState] = useState<TxState>({ step: "idle" });

  async function send({ label, to, method, args = [] }: Call): Promise<boolean> {
    if (!account || !provider) return false;
    let hash: string | undefined;
    try {
      setState({ step: "checking", label });
      const data = abi.encodeFunctionData(method, args);
      const gas = await new Contract(to, abi, reader).getFunction(method).estimateGas(...args, { from: account });

      setState({ step: "signing", label });
      const signer = await new BrowserProvider(provider).getSigner(account);
      hash = await signer.sendUncheckedTransaction({ to, data, chainId: CHAIN_ID, gasLimit: (gas * 12n) / 10n });

      setState({ step: "pending", label, hash });
      const receipt = await waitForReceipt(hash);
      if (!receipt) {
        setState({ step: "failed", label, hash, message: "Still waiting after 2 minutes. Check it on BscScan before trying again." });
        return false;
      }
      await refresh(receipt.blockNumber);
      if (receipt.status !== 1) {
        setState({ step: "failed", label, hash, message: "The transaction was mined but reverted. Only the gas fee was spent." });
        return false;
      }
      setState({ step: "done", label, hash });
      return true;
    } catch (cause) {
      setState({ step: isRejection(cause) ? "rejected" : "failed", label, hash, message: explainError(cause) });
      return false;
    }
  }

  const busy = state.step === "checking" || state.step === "signing" || state.step === "pending";
  return { state, busy, send };
}

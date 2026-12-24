"use client";

import type { ReactNode } from "react";
import { EXPLORER_URL } from "@/lib/chain";
import type { TxState } from "@/lib/transaction";
import { useWallet } from "@/lib/wallet";
import { Button } from "./ui";
import { ConnectButton } from "./WalletButton";

export function SubmitButton({ disabled, children }: { disabled?: boolean; children: ReactNode }) {
  const { account, wrongNetwork, switchNetwork } = useWallet();
  if (!account) return <ConnectButton className="w-full" />;
  if (wrongNetwork) {
    return (
      <Button className="w-full" onClick={switchNetwork}>
        Switch to BNB Smart Chain
      </Button>
    );
  }
  return (
    <Button type="submit" className="w-full" disabled={disabled}>
      {children}
    </Button>
  );
}

function describe(state: Exclude<TxState, { step: "idle" }>) {
  switch (state.step) {
    case "checking":
      return "Checking the transaction before it goes to your wallet.";
    case "signing":
      return "Waiting for your signature. Open your wallet to continue.";
    case "pending":
      return "Sent. Waiting for BNB Smart Chain to confirm it.";
    case "done":
      return "Confirmed.";
    default:
      return state.message;
  }
}

export function TransactionStatus({ state }: { state: TxState }) {
  const hash = "hash" in state ? state.hash : undefined;
  const color = state.step === "done" ? "border-done" : state.step === "failed" ? "border-active" : "border-soft";
  return (
    <div aria-live="polite" className="empty:absolute">
      {state.step !== "idle" && (
        <div data-step={state.step} className={`border-l-4 bg-zone px-4 py-3 ${color}`}>
          <p className="font-semibold">{state.label}</p>
          <p>{describe(state)}</p>
          {hash && (
            <a href={`${EXPLORER_URL}/tx/${hash}`} target="_blank" rel="noreferrer" className="inline-block py-1 underline">
              View on BscScan
            </a>
          )}
        </div>
      )}
    </div>
  );
}

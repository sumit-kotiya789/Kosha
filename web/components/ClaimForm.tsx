"use client";

import type { FormEvent } from "react";
import { TOKEN_ADDRESS } from "@/lib/chain";
import { formatWait } from "@/lib/format";
import { useTransaction } from "@/lib/transaction";
import { useVault } from "@/lib/vault";
import { SubmitButton, TransactionStatus } from "./Transaction";

export function ClaimForm() {
  const { vault, position } = useVault();
  const { state, busy, send } = useTransaction();
  const wait = vault && position ? Number(position.nextClaimAt) - vault.time : 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    await send({ label: "Claim 1,000 dUSDT", to: TOKEN_ADDRESS, method: "claim" });
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <p>Each wallet can claim 1,000 dUSDT every 24 hours. You only pay the BNB gas fee.</p>
      {position?.bnb === 0n && <p className="font-semibold text-active">This wallet has no BNB, so it cannot pay for gas yet.</p>}
      <SubmitButton disabled={busy || !position || wait > 0}>{wait > 0 ? `Next claim in ${formatWait(wait)}` : "Claim 1,000 dUSDT"}</SubmitButton>
      <TransactionStatus state={state} />
    </form>
  );
}

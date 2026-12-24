"use client";

import { type FormEvent, useState } from "react";
import { formatUnits } from "ethers";
import { quoteRedeem, VAULT_ADDRESS } from "@/lib/chain";
import { formatDeduction, formatPercent, formatShares, formatTokens, parseAmount, SHARE_DECIMALS, withSlippage } from "@/lib/format";
import { useTransaction } from "@/lib/transaction";
import { useQuote, useVault } from "@/lib/vault";
import { SubmitButton, TransactionStatus } from "./Transaction";
import { Entry, Field, Ledger } from "./ui";

export function RedeemForm() {
  const { vault, position } = useVault();
  const { state, busy, send } = useTransaction();
  const [text, setText] = useState("");

  const shares = parseAmount(text, SHARE_DECIMALS);
  const quote = useQuote(quoteRedeem, shares);

  let problem: string | null = null;
  if (text && shares === null) problem = "Enter a plain number, such as 100 or 12.5.";
  else if (shares === 0n) problem = "Enter an amount above zero.";
  else if (position && shares && shares > position.shares) problem = `You only have ${formatShares(position.shares)}.`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!position || !shares || !quote) return;
    const args = [shares, position.address, position.address, withSlippage(quote.net)];
    const label = `Redeem ${formatShares(shares)}`;
    if (await send({ label, to: VAULT_ADDRESS, method: "redeemWithMinAssets", args })) setText("");
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field
        id="redeem"
        label="Shares to redeem"
        inputMode="decimal"
        placeholder="0.00"
        value={text}
        disabled={busy}
        onChange={(event) => setText(event.target.value)}
        onMax={position ? () => setText(formatUnits(position.shares, SHARE_DECIMALS)) : undefined}
        hint={position && `You hold: ${formatShares(position.shares)}`}
        problem={problem}
      />
      <Ledger>
        <Entry label="Value">{quote ? formatTokens(quote.gross) : "–"}</Entry>
        <Entry label="Withdrawal fee" note={vault ? formatPercent(vault.feeBps) : undefined}>
          {quote ? formatDeduction(quote.gross - quote.net) : "–"}
        </Entry>
        <Entry label="You receive" total>
          {quote ? formatTokens(quote.net) : "–"}
        </Entry>
      </Ledger>
      <SubmitButton disabled={busy || !position || !quote || problem !== null}>Redeem</SubmitButton>
      <TransactionStatus state={state} />
    </form>
  );
}

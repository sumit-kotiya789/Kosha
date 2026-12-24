"use client";

import { type FormEvent, useState } from "react";
import { formatUnits } from "ethers";
import { quoteDeposit, TOKEN_ADDRESS, VAULT_ADDRESS } from "@/lib/chain";
import { formatShares, formatTokens, parseAmount, TOKEN_DECIMALS, withSlippage } from "@/lib/format";
import { useTransaction } from "@/lib/transaction";
import { useQuote, useVault } from "@/lib/vault";
import { SubmitButton, TransactionStatus } from "./Transaction";
import { Entry, Field, Ledger } from "./ui";

export function DepositForm() {
  const { vault, position } = useVault();
  const { state, busy, send } = useTransaction();
  const [text, setText] = useState("");

  const amount = parseAmount(text, TOKEN_DECIMALS);
  const shares = useQuote(quoteDeposit, amount);
  const needsApproval = Boolean(position && amount && position.allowance < amount);

  let problem: string | null = null;
  if (vault?.paused) problem = "Deposits are paused right now. Withdrawals still work.";
  else if (text && amount === null) problem = "Enter a plain number, such as 100 or 12.5.";
  else if (amount === 0n) problem = "Enter an amount above zero.";
  else if (position && amount && amount > position.tokens) problem = `You only have ${formatTokens(position.tokens)}.`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!position || !amount || shares === null) return;
    if (needsApproval) {
      await send({ label: `Approve ${formatTokens(amount)}`, to: TOKEN_ADDRESS, method: "approve", args: [VAULT_ADDRESS, amount] });
      return;
    }
    const args = [amount, position.address, withSlippage(shares)];
    const label = `Deposit ${formatTokens(amount)}`;
    if (await send({ label, to: VAULT_ADDRESS, method: "depositWithMinShares", args })) setText("");
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field
        id="deposit"
        label="Amount in dUSDT"
        inputMode="decimal"
        placeholder="0.00"
        value={text}
        disabled={busy}
        onChange={(event) => setText(event.target.value)}
        onMax={position ? () => setText(formatUnits(position.tokens, TOKEN_DECIMALS)) : undefined}
        hint={position && `In your wallet: ${formatTokens(position.tokens)}`}
        problem={problem}
      />
      <Ledger>
        <Entry label="You receive">{shares === null ? "–" : formatShares(shares)}</Entry>
        <Entry label="At least" note="Otherwise the deposit is cancelled">
          {shares === null ? "–" : formatShares(withSlippage(shares))}
        </Entry>
      </Ledger>
      <p className="text-sm text-soft">
        A deposit takes two signatures. First you approve this exact amount, then you deposit it.
      </p>
      <SubmitButton disabled={busy || !position || !amount || shares === null || problem !== null}>
        {needsApproval ? "1 of 2: Approve" : "Deposit"}
      </SubmitButton>
      <TransactionStatus state={state} />
    </form>
  );
}

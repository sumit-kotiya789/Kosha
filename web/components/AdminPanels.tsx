"use client";

import { isAddress } from "ethers";
import { type FormEvent, useState } from "react";
import { type Position, type Snapshot, TOKEN_ADDRESS, VAULT_ADDRESS } from "@/lib/chain";
import { formatPercent, formatTokens, parseAmount, shortAddress, TOKEN_DECIMALS } from "@/lib/format";
import { useTransaction } from "@/lib/transaction";
import { useVault } from "@/lib/vault";
import { useWallet } from "@/lib/wallet";
import { SubmitButton, TransactionStatus } from "./Transaction";
import { Field, Panel } from "./ui";
import { ConnectButton } from "./WalletButton";

const MAX_FEE_BPS = 100n;

type PanelProps = { vault: Snapshot; position: Position };

export function AdminPanels() {
  const { account } = useWallet();
  const { vault, position, offline } = useVault();

  if (!account) {
    return (
      <div className="mt-8">
        <p className="mb-4">Connect the wallet that holds a role.</p>
        <ConnectButton />
      </div>
    );
  }
  if (!vault || !position) return <p className="mt-8">{offline ? "Your roles could not be read." : "Reading your roles…"}</p>;

  const { roles } = position;
  if (!roles.yield && !roles.fee && !roles.pauser) {
    return <p className="mt-8">{shortAddress(account)} holds no role on this vault, so there is nothing to change here.</p>;
  }
  return (
    <div className="mt-8 grid items-start gap-6 md:grid-cols-2">
      {roles.yield && <YieldPanel vault={vault} position={position} />}
      {roles.pauser && <PausePanel vault={vault} />}
      {roles.fee && <FeePanel vault={vault} />}
      {roles.fee && <RecipientPanel vault={vault} />}
    </div>
  );
}

function YieldPanel({ vault, position }: PanelProps) {
  const { state, busy, send } = useTransaction();
  const [text, setText] = useState("");
  const amount = parseAmount(text, TOKEN_DECIMALS);
  const needsApproval = amount !== null && position.allowance < amount;

  let problem: string | null = null;
  if (vault.totalShares === 0n) problem = "Nobody holds shares yet. Make a deposit before adding yield.";
  else if (text && !amount) problem = "Enter a number above zero, such as 10.";
  else if (amount && amount > position.tokens) problem = `You only have ${formatTokens(position.tokens)}.`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!amount) return;
    if (needsApproval) {
      await send({ label: `Approve ${formatTokens(amount)}`, to: TOKEN_ADDRESS, method: "approve", args: [VAULT_ADDRESS, amount] });
    } else if (await send({ label: `Add ${formatTokens(amount)} yield`, to: VAULT_ADDRESS, method: "distributeYield", args: [amount] })) {
      setText("");
    }
  }

  return (
    <Panel title="Add yield">
      <form onSubmit={submit} className="grid gap-4">
        <Field
          id="yield"
          label="Yield in dUSDT"
          inputMode="decimal"
          placeholder="0.00"
          value={text}
          disabled={busy}
          onChange={(event) => setText(event.target.value)}
          hint={
            vault.lockedYield > 0n
              ? `${formatTokens(vault.lockedYield)} is still locked. Adding more restarts the 24 hours for all of it.`
              : "It unlocks evenly over the next 24 hours."
          }
          problem={problem}
        />
        <SubmitButton disabled={busy || !amount || problem !== null}>{needsApproval ? "1 of 2: Approve" : "Add yield"}</SubmitButton>
        <TransactionStatus state={state} />
      </form>
    </Panel>
  );
}

function PausePanel({ vault }: { vault: Snapshot }) {
  const { state, busy, send } = useTransaction();
  const action = vault.paused ? "Open deposits" : "Pause deposits";

  async function submit(event: FormEvent) {
    event.preventDefault();
    await send({ label: action, to: VAULT_ADDRESS, method: vault.paused ? "unpause" : "pause" });
  }

  return (
    <Panel title="Deposits">
      <form onSubmit={submit} className="grid gap-4">
        <p>Deposits are {vault.paused ? "paused" : "open"}. Withdrawals work in both cases.</p>
        <SubmitButton disabled={busy}>{action}</SubmitButton>
        <TransactionStatus state={state} />
      </form>
    </Panel>
  );
}

function FeePanel({ vault }: { vault: Snapshot }) {
  const { state, busy, send } = useTransaction();
  const [text, setText] = useState("");
  const bps = parseAmount(text, 2);

  let problem: string | null = null;
  if (text && bps === null) problem = "Enter a percentage with at most 2 decimals, such as 0.10.";
  else if (bps !== null && bps > MAX_FEE_BPS) problem = `The fee can never be above ${formatPercent(MAX_FEE_BPS)}.`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (bps === null) return;
    if (await send({ label: `Set the fee to ${formatPercent(bps)}`, to: VAULT_ADDRESS, method: "setFee", args: [bps] })) setText("");
  }

  return (
    <Panel title="Withdrawal fee">
      <form onSubmit={submit} className="grid gap-4">
        <Field
          id="fee"
          label="New fee in percent"
          inputMode="decimal"
          placeholder="0.10"
          value={text}
          disabled={busy}
          onChange={(event) => setText(event.target.value)}
          hint={`Now: ${formatPercent(vault.feeBps)}`}
          problem={problem}
        />
        <SubmitButton disabled={busy || bps === null || problem !== null}>Set fee</SubmitButton>
        <TransactionStatus state={state} />
      </form>
    </Panel>
  );
}

function RecipientPanel({ vault }: { vault: Snapshot }) {
  const { state, busy, send } = useTransaction();
  const [text, setText] = useState("");
  const recipient = text.trim();
  const problem = recipient && !isAddress(recipient) ? "This is not a valid address. Copy it again from your wallet." : null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const label = `Send fees to ${shortAddress(recipient)}`;
    if (await send({ label, to: VAULT_ADDRESS, method: "setFeeRecipient", args: [recipient] })) setText("");
  }

  return (
    <Panel title="Fee recipient">
      <form onSubmit={submit} className="grid gap-4">
        <Field
          id="recipient"
          label="New address"
          placeholder="0x…"
          spellCheck={false}
          value={text}
          disabled={busy}
          onChange={(event) => setText(event.target.value)}
          hint={<span className="wrap-anywhere">Now: {vault.feeRecipient}</span>}
          problem={problem}
        />
        <SubmitButton disabled={busy || !recipient || problem !== null}>Set recipient</SubmitButton>
        <TransactionStatus state={state} />
      </form>
    </Panel>
  );
}

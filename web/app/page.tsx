"use client";

import { useState } from "react";
import { ClaimForm } from "@/components/ClaimForm";
import { DepositForm } from "@/components/DepositForm";
import { RedeemForm } from "@/components/RedeemForm";
import { Entry, Ledger, Panel } from "@/components/ui";
import { formatDeduction, formatPercent, formatPrice, formatShares, formatTokens, formatWait } from "@/lib/format";
import { useVault } from "@/lib/vault";

export default function VaultPage() {
  return (
    <>
      <SharePrice />
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="grid gap-6">
          <YourEntry />
          <VaultEntry />
        </div>
        <div className="grid gap-6 max-lg:order-first">
          <MoveFunds />
          <Panel title="Get demo dUSDT">
            <ClaimForm />
          </Panel>
        </div>
      </div>
    </>
  );
}

function SharePrice() {
  const { vault } = useVault();
  return (
    <div>
      <h1 className="text-xl font-medium text-soft">Price of one vault share</h1>
      <p className="font-head text-5xl leading-tight font-semibold tabular-nums sm:text-6xl">
        {vault ? formatPrice(vault.sharePrice) : "–"} <span className="text-2xl font-medium">dUSDT</span>
      </p>
      <p className="max-w-[60ch] text-soft">
        Deposit dUSDT and you get shares. When yield unlocks, every share is worth more. Redeem shares to take your dUSDT back.
      </p>
    </div>
  );
}

function MoveFunds() {
  const [mode, setMode] = useState<"deposit" | "redeem">("deposit");
  return (
    <Panel title="Move funds">
      <div role="group" aria-label="Choose an action" className="mb-5 grid grid-cols-2 gap-1 rounded-md bg-zone p-1">
        {(["deposit", "redeem"] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={mode === name}
            onClick={() => setMode(name)}
            className="min-h-11 rounded capitalize aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:text-active aria-pressed:shadow-sm"
          >
            {name}
          </button>
        ))}
      </div>
      {mode === "deposit" ? <DepositForm /> : <RedeemForm />}
    </Panel>
  );
}

function YourEntry() {
  const { position } = useVault();
  if (!position) {
    return (
      <Panel title="Your entry">
        <p>Connect a wallet to see your shares, what they are worth and the fee for leaving.</p>
      </Panel>
    );
  }
  return (
    <Panel title="Your entry">
      <Ledger>
        <Entry label="dUSDT in your wallet">{formatTokens(position.tokens)}</Entry>
        <Entry label="Vault shares">{formatShares(position.shares)}</Entry>
        <Entry label="Value of your shares">{formatTokens(position.gross)}</Entry>
        <Entry label="Fee if you redeem all">{formatDeduction(position.gross - position.net)}</Entry>
        <Entry label="You would receive" total>
          {formatTokens(position.net)}
        </Entry>
      </Ledger>
    </Panel>
  );
}

function VaultEntry() {
  const { vault } = useVault();
  const unlocking = vault !== null && vault.lockedYield > 0n;
  return (
    <Panel title="The vault">
      <Ledger>
        <Entry label="Held for depositors">{vault ? formatTokens(vault.totalAssets) : "–"}</Entry>
        <Entry label="Shares issued">{vault ? formatShares(vault.totalShares) : "–"}</Entry>
        <Entry
          label="Yield still locked"
          note={unlocking ? `Fully unlocked in ${formatWait(Number(vault.unlockEndsAt) - vault.time)}` : "New yield unlocks over 24 hours"}
        >
          {vault ? formatTokens(vault.lockedYield) : "–"}
        </Entry>
        <Entry label="Withdrawal fee" note="Never above 1%">
          {vault ? formatPercent(vault.feeBps) : "–"}
        </Entry>
        <Entry label="Deposits">{vault ? (vault.paused ? "Paused" : "Open") : "–"}</Entry>
      </Ledger>
    </Panel>
  );
}

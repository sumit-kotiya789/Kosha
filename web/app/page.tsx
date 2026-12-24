"use client";

import { useState } from "react";
import { ClaimForm } from "@/components/ClaimForm";
import { DepositForm } from "@/components/DepositForm";
import { RedeemForm } from "@/components/RedeemForm";
import { Choice, Entry, Ledger, Panel } from "@/components/ui";
import { UNLOCK_SECONDS } from "@/lib/chain";
import { formatDeduction, formatPercent, formatPrice, formatShares, formatTokens, formatWait } from "@/lib/format";
import { useVault } from "@/lib/vault";

export default function VaultPage() {
  return (
    <>
      <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <SharePrice />
        <YieldClock />
      </div>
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

function YieldClock() {
  const { vault } = useVault();
  const secondsLeft = vault ? Math.max(0, Number(vault.unlockEndsAt) - vault.time) : 0;
  return (
    <div className="border-l-4 border-active/50 pl-5">
      <h2 className="text-xl font-medium text-soft">Yield unlock</h2>
      {vault && secondsLeft > 0 ? (
        <>
          <progress max={UNLOCK_SECONDS} value={UNLOCK_SECONDS - secondsLeft} aria-label="Share of the yield that is unlocked" className="mt-2 block h-3 w-full" />
          <p className="mt-2">
            {formatTokens(vault.lockedYield)} still locked. Fully unlocked in {formatWait(secondsLeft)}.
          </p>
        </>
      ) : (
        <p className="mt-1">{vault ? "No yield is unlocking right now. " : ""}New yield unlocks evenly over 24 hours.</p>
      )}
    </div>
  );
}

function MoveFunds() {
  const [mode, setMode] = useState<"deposit" | "redeem">("deposit");
  return (
    <Panel title="Move funds">
      <Choice label="Choose an action" options={{ deposit: "Deposit", redeem: "Redeem" }} value={mode} onChange={setMode} />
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
  return (
    <Panel title="The vault">
      <Ledger>
        <Entry label="Held for depositors">{vault ? formatTokens(vault.totalAssets) : "–"}</Entry>
        <Entry label="Shares issued">{vault ? formatShares(vault.totalShares) : "–"}</Entry>
        <Entry label="Yield still locked" note="Not part of the share price yet">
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

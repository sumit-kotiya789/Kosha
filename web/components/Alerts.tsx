"use client";

import type { ReactNode } from "react";
import { useVault } from "@/lib/vault";
import { useWallet } from "@/lib/wallet";
import { Button } from "./ui";

function Alert({ action, onAction, children }: { action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <div role="alert" className="border-b border-line bg-active-soft">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <p>{children}</p>
        {action && (
          <Button tone="plain" onClick={onAction}>
            {action}
          </Button>
        )}
      </div>
    </div>
  );
}

export function Alerts() {
  const { wrongNetwork, switchNetwork, error } = useWallet();
  const { offline, vault, refresh } = useVault();
  return (
    <>
      <p className="border-b border-line bg-zone">
        <span className="mx-auto block max-w-7xl px-4 py-2 sm:px-6">
          Demo project. dUSDT has no value and is not Tether USDT. The yield is simulated: the owner pays it in.
        </span>
      </p>
      {error && <Alert>{error}</Alert>}
      {wrongNetwork && (
        <Alert action="Switch network" onAction={switchNetwork}>
          Your wallet is on another network. Kosha runs on BNB Smart Chain.
        </Alert>
      )}
      {offline && (
        <Alert action="Try again" onAction={() => refresh()}>
          The BNB Smart Chain node did not answer. {vault ? "The numbers below may be out of date." : "The vault cannot be shown yet."}
        </Alert>
      )}
    </>
  );
}

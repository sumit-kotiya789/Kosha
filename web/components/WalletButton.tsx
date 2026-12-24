"use client";

import { shortAddress } from "@/lib/format";
import { useWallet } from "@/lib/wallet";
import { Button } from "./ui";

const LIST_ID = "wallet-list";

export function ConnectButton({ className }: { className?: string }) {
  return (
    <Button popoverTarget={LIST_ID} className={className}>
      Connect wallet
    </Button>
  );
}

export function WalletButton() {
  const { account, disconnect } = useWallet();
  return (
    <>
      {account ? (
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="font-semibold tabular-nums" title={account}>
            {shortAddress(account)}
          </span>
          <Button tone="plain" onClick={disconnect}>
            Disconnect
          </Button>
        </div>
      ) : (
        <Button tone="plain" popoverTarget={LIST_ID}>
          Connect wallet
        </Button>
      )}
      <WalletList />
    </>
  );
}

function WalletList() {
  const { wallets, connect } = useWallet();
  return (
    <div
      id={LIST_ID}
      popover="auto"
      role="dialog"
      aria-labelledby="wallet-list-title"
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-line bg-card p-6 text-ink shadow-xl backdrop:bg-black/50"
    >
      <h2 id="wallet-list-title" className="text-2xl font-semibold">
        {wallets.length > 0 ? "Choose a wallet" : "No wallet found"}
      </h2>
      {wallets.length > 0 ? (
        <ul className="mt-4 grid gap-2">
          {wallets.map((wallet) => (
            <li key={wallet.id}>
              <Button tone="plain" className="w-full" popoverTarget={LIST_ID} popoverTargetAction="hide" onClick={() => connect(wallet)}>
                {wallet.name}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3">
          Install a browser wallet such as TokenPocket or MetaMask, then reload this page. On a phone, open this page in the browser inside your wallet app.
        </p>
      )}
      <Button tone="plain" className="mt-4 w-full" popoverTarget={LIST_ID} popoverTargetAction="hide">
        Close
      </Button>
    </div>
  );
}

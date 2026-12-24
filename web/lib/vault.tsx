"use client";

import { createContext, type ReactNode, use, useCallback, useEffect, useRef, useState } from "react";
import { type Position, readSnapshot, type Snapshot } from "./chain";
import { useWallet } from "./wallet";

const POLL_MS = 12_000;

type VaultContextValue = {
  vault: Snapshot | null;
  position: Position | null;
  offline: boolean;
  refresh(minBlock?: number): Promise<void>;
};

const VaultContext = createContext<VaultContextValue | null>(null);

export function useVault() {
  const value = use(VaultContext);
  if (!value) throw new Error("useVault needs VaultProvider");
  return value;
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function VaultProvider({ children }: { children: ReactNode }) {
  const { account } = useWallet();
  const [vault, setVault] = useState<Snapshot | null>(null);
  const [offline, setOffline] = useState(false);
  const latest = useRef(0);

  const refresh = useCallback(
    async (minBlock = 0) => {
      const ticket = ++latest.current;
      try {
        let next = await readSnapshot(account);
        for (let tries = 0; next.block < minBlock && tries < 10; tries++) {
          await sleep(1_000);
          next = await readSnapshot(account);
        }
        if (ticket !== latest.current) return;
        setVault(next);
        setOffline(false);
      } catch {
        if (ticket === latest.current) setOffline(true);
      }
    },
    [account],
  );

  useEffect(() => {
    const poll = () => {
      if (!document.hidden) refresh();
    };
    const first = setTimeout(poll, 0);
    const timer = setInterval(poll, POLL_MS);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [refresh]);

  const position = vault?.position?.address === account ? vault.position : null;
  return <VaultContext value={{ vault, position, offline, refresh }}>{children}</VaultContext>;
}

export function useQuote<T>(read: (amount: bigint) => Promise<T>, amount: bigint | null): T | null {
  const { vault } = useVault();
  const [quote, setQuote] = useState<{ amount: bigint; value: T } | null>(null);
  const block = vault?.block;

  useEffect(() => {
    if (!amount) return;
    let current = true;
    const timer = setTimeout(() => {
      read(amount).then(
        (value) => current && setQuote({ amount, value }),
        () => {},
      );
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [read, amount, block]);

  return quote && quote.amount === amount ? quote.value : null;
}

"use client";

import { type Eip1193Provider, getAddress } from "ethers";
import { createContext, type ReactNode, use, useCallback, useEffect, useState } from "react";
import { CHAIN_ID, EXPLORER_URL, PUBLIC_RPC_URL } from "./chain";
import { explainError, walletCode } from "./errors";

type InjectedProvider = Eip1193Provider & {
  on?(event: string, listener: (value: never) => void): void;
  removeListener?(event: string, listener: (value: never) => void): void;
};

type InjectedWallet = { id: string; name: string; provider: InjectedProvider };

type Connection = { wallet: InjectedWallet; account: string; chainId: number };

type WalletContextValue = {
  wallets: InjectedWallet[];
  account: string | null;
  provider: InjectedProvider | null;
  wrongNetwork: boolean;
  error: string | null;
  connect(wallet: InjectedWallet): Promise<void>;
  disconnect(): void;
  switchNetwork(): Promise<void>;
};

declare global {
  interface Window {
    ethereum?: InjectedProvider;
  }
}

const STORAGE_KEY = "kosha-wallet";
const CHAIN_HEX = `0x${CHAIN_ID.toString(16)}`;

const WalletContext = createContext<WalletContextValue | null>(null);

export function useWallet() {
  const value = use(WalletContext);
  if (!value) throw new Error("useWallet needs WalletProvider");
  return value;
}

async function openConnection(wallet: InjectedWallet, method: "eth_accounts" | "eth_requestAccounts") {
  const [account] = (await wallet.provider.request({ method })) as string[];
  if (!account) return null;
  const chainId = Number(await wallet.provider.request({ method: "eth_chainId" }));
  return { wallet, account: getAddress(account), chainId };
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallets, setWallets] = useState<InjectedWallet[]>([]);
  const [connection, setConnection] = useState<Connection | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const found = new Map<string, InjectedWallet>();
    const add = (wallet: InjectedWallet) => {
      found.set(wallet.id, wallet);
      setWallets([...found.values()]);
      if (localStorage.getItem(STORAGE_KEY) === wallet.id) {
        openConnection(wallet, "eth_accounts").then(setConnection, () => {});
      }
    };
    const onAnnounce = (event: Event) => {
      const { info, provider } = (event as CustomEvent).detail;
      if (!found.has(info.rdns)) add({ id: info.rdns, name: info.name, provider });
    };

    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    const timer = setTimeout(() => {
      const injected = window.ethereum;
      if (injected && ![...found.values()].some((wallet) => wallet.provider === injected)) {
        add({ id: "injected", name: "Browser wallet", provider: injected });
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
    };
  }, []);

  const wallet = connection?.wallet;
  useEffect(() => {
    if (!wallet) return;
    const onAccounts = ([account]: string[]) =>
      setConnection((current) => (current && account ? { ...current, account: getAddress(account) } : null));
    const onChain = (chainId: string) => setConnection((current) => current && { ...current, chainId: Number(chainId) });

    wallet.provider.on?.("accountsChanged", onAccounts);
    wallet.provider.on?.("chainChanged", onChain);
    return () => {
      wallet.provider.removeListener?.("accountsChanged", onAccounts);
      wallet.provider.removeListener?.("chainChanged", onChain);
    };
  }, [wallet]);

  const connect = useCallback(async (chosen: InjectedWallet) => {
    setError(null);
    try {
      setConnection(await openConnection(chosen, "eth_requestAccounts"));
      localStorage.setItem(STORAGE_KEY, chosen.id);
    } catch (cause) {
      setError(explainError(cause));
    }
  }, []);

  const disconnect = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setConnection(null);
  }, []);

  const switchNetwork = useCallback(async () => {
    if (!wallet) return;
    setError(null);
    try {
      try {
        await wallet.provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_HEX }] });
      } catch (cause) {
        if (walletCode(cause) !== 4902) throw cause;
        await wallet.provider.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: CHAIN_HEX,
              chainName: "BNB Smart Chain",
              nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
              rpcUrls: [PUBLIC_RPC_URL],
              blockExplorerUrls: [EXPLORER_URL],
            },
          ],
        });
      }
      setConnection(await openConnection(wallet, "eth_accounts"));
    } catch (cause) {
      setError(explainError(cause));
    }
  }, [wallet]);

  return (
    <WalletContext
      value={{
        wallets,
        account: connection?.account ?? null,
        provider: wallet?.provider ?? null,
        wrongNetwork: connection !== null && connection.chainId !== CHAIN_ID,
        error,
        connect,
        disconnect,
        switchNetwork,
      }}
    >
      {children}
    </WalletContext>
  );
}

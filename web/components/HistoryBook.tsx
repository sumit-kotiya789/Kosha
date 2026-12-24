"use client";

import { useEffect, useState } from "react";
import { EXPLORER_URL } from "@/lib/chain";
import { formatTokens } from "@/lib/format";
import { describeEntry, type HistoryEntry, type HistoryPage, mergeEntries, type Total, type Totals } from "@/lib/history";
import type { SyncResult } from "@/server/indexer";
import { useWallet } from "@/lib/wallet";
import { Button, Choice, Entry, Ledger, Panel } from "./ui";
import { ConnectButton } from "./WalletButton";

const POLL_MS = 15_000;

type Book = HistoryPage & { wallet: string | null };

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

function fetchPage(wallet: string | null, before?: string) {
  const query = new URLSearchParams();
  if (wallet) query.set("wallet", wallet);
  if (before) query.set("before", before);
  return fetchJson<HistoryPage>(`/api/history?${query}`);
}

function useSync() {
  const [state, setState] = useState({ round: 0, blocksLeft: null as number | null, failed: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let timer = setTimeout(run, 0);

    async function run() {
      let blocksLeft: number | null = null;
      if (!document.hidden) {
        try {
          ({ blocksLeft } = await fetchJson<SyncResult>("/api/sync", { method: "POST" }));
          if (active) setState(({ round }) => ({ round: round + 1, blocksLeft, failed: false }));
        } catch {
          if (active) setState(({ round }) => ({ round, blocksLeft: null, failed: true }));
        }
      }
      if (active) timer = setTimeout(run, blocksLeft ? 0 : POLL_MS);
    }

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [attempt]);

  return { ...state, retry: () => setAttempt(attempt + 1) };
}

export function HistoryBook() {
  const { account } = useWallet();
  const sync = useSync();
  const [choice, setChoice] = useState<"wallet" | "vault" | null>(null);
  const scope = choice ?? (account ? "wallet" : "vault");

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <Panel title={scope === "wallet" ? "Your entries" : "All entries"}>
        <Choice label="Choose whose history to show" options={{ wallet: "Your wallet", vault: "Whole vault" }} value={scope} onChange={setChoice} />
        {scope === "wallet" && !account ? (
          <>
            <p className="mb-4">Connect a wallet to see its deposits, redemptions and share transfers.</p>
            <ConnectButton />
          </>
        ) : (
          <Entries wallet={scope === "wallet" ? account : null} sync={sync} />
        )}
      </Panel>
      <VaultTotals round={sync.round} />
    </div>
  );
}

function Entries({ wallet, sync }: { wallet: string | null; sync: ReturnType<typeof useSync> }) {
  const [saved, setBook] = useState<Book | null>(null);
  const [failedToLoad, setFailedToLoad] = useState(false);
  const { round, blocksLeft, retry } = sync;
  const failed = sync.failed || failedToLoad;
  const book = saved?.wallet === wallet ? saved : null;

  useEffect(() => {
    let active = true;
    fetchPage(wallet).then(
      (page) => {
        if (!active) return;
        setFailedToLoad(false);
        setBook((current) => {
          if (current?.wallet !== wallet) return { ...page, wallet };
          return { ...page, wallet, entries: mergeEntries(current.entries, page.entries), older: current.older };
        });
      },
      () => active && setFailedToLoad(true),
    );
    return () => {
      active = false;
    };
  }, [wallet, round]);

  const showOlder = async (cursor: string) => {
    try {
      const page = await fetchPage(wallet, cursor);
      setBook((current) => (current?.wallet === wallet ? { ...current, entries: mergeEntries(current.entries, page.entries), older: page.older } : current));
    } catch {
      setFailedToLoad(true);
    }
  };

  return (
    <>
      <p role="status" className="mb-3 text-sm text-soft">
        {blocksLeft
          ? `Reading the chain. ${blocksLeft.toLocaleString("en-US")} blocks left.`
          : book?.syncedBlock
            ? `Read up to block ${book.syncedBlock.toLocaleString("en-US")}. A new transaction takes up to half a minute to appear.`
            : "Reading the chain."}
      </p>
      {failed && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 border-l-4 border-active bg-active-soft px-4 py-3">
          <p>The history could not be updated. {book && "The list below may be out of date."}</p>
          <Button tone="plain" onClick={retry}>
            Try again
          </Button>
        </div>
      )}
      {book && <EntryList entries={book.entries} empty={wallet ? "This wallet has no entries yet." : "The vault has no entries yet."} />}
      {book?.older && (
        <Button tone="plain" className="mt-4 w-full" onClick={() => showOlder(book.older!)}>
          Show older entries
        </Button>
      )}
    </>
  );
}

function EntryList({ entries, empty }: { entries: HistoryEntry[]; empty: string }) {
  if (entries.length === 0) return <p>{empty}</p>;
  return (
    <ol className="border-t border-line">
      {entries.map((entry) => {
        const { title, detail, tokens, shares } = describeEntry(entry);
        return (
          <li key={`${entry.txHash}-${entry.logIndex}`} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] border-b border-line">
            <div className="py-2.5 pr-3">
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-soft">{detail}</p>
              <a href={`${EXPLORER_URL}/tx/${entry.txHash}`} target="_blank" rel="noreferrer" className="-mb-2.5 inline-flex min-h-11 items-center text-sm underline">
                <span className="sr-only">View on BscScan, </span>
                <time dateTime={entry.time}>{new Date(entry.time).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</time>
              </a>
            </div>
            <div className="border-l border-active/50 py-2.5 pl-3 text-right font-head tabular-nums wrap-anywhere">
              {tokens && <p className="text-lg">{tokens}</p>}
              {shares && <p className="text-soft">{shares}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function VaultTotals({ round }: { round: number }) {
  const [totals, setTotals] = useState<Totals | null>(null);

  useEffect(() => {
    fetchJson<{ totals: Totals }>("/api/stats").then(
      (stats) => setTotals(stats.totals),
      () => {},
    );
  }, [round]);

  const amount = (total?: Total) => (total ? formatTokens(BigInt(total.amount)) : "–");
  const times = (total?: Total) => (total ? `${total.count} ${total.count === 1 ? "entry" : "entries"}` : undefined);
  return (
    <Panel title="Since the start">
      <Ledger>
        <Entry label="Deposited" note={times(totals?.deposited)}>
          {amount(totals?.deposited)}
        </Entry>
        <Entry label="Paid out to depositors" note={times(totals?.withdrawn)}>
          {amount(totals?.withdrawn)}
        </Entry>
        <Entry label="Yield added by the owner" note={times(totals?.yieldAdded)}>
          {amount(totals?.yieldAdded)}
        </Entry>
        <Entry label="Withdrawal fees" note={times(totals?.feesPaid)}>
          {amount(totals?.feesPaid)}
        </Entry>
      </Ledger>
    </Panel>
  );
}

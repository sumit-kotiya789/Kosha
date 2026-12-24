import type { Metadata } from "next";
import { HistoryBook } from "@/components/HistoryBook";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <>
      <h1 className="text-4xl font-semibold">History</h1>
      <p className="mt-1 max-w-[60ch] text-soft">
        Every deposit, redemption and yield payment, read from the events of the vault contract. Balances and prices never come from here.
      </p>
      <HistoryBook />
    </>
  );
}

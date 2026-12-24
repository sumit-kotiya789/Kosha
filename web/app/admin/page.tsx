import type { Metadata } from "next";
import { AdminPanels } from "@/components/AdminPanels";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <>
      <h1 className="text-4xl font-semibold">Admin</h1>
      <p className="mt-1 max-w-[60ch] text-soft">
        The contract checks the role on every call. This page only hides what would fail anyway. No role can move the funds of a depositor.
      </p>
      <AdminPanels />
    </>
  );
}

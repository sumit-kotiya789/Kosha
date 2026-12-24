import type { Metadata } from "next";
import { ArchitectureMap } from "@/components/ArchitectureMap";

export const metadata: Metadata = { title: "Architecture" };

export default function ArchitecturePage() {
  return (
    <>
      <h1 className="text-4xl font-semibold">Architecture</h1>
      <p className="mt-1 max-w-[60ch] text-soft">
        Choose a box to see what it does, or follow a flow step by step.
      </p>
      <ArchitectureMap />
    </>
  );
}

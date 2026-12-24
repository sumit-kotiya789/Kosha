import type { Metadata } from "next";
import { ArchitectureMap } from "@/components/ArchitectureMap";
import { projectMap } from "@/lib/map";

export const metadata: Metadata = { title: "Architecture" };

export default function ArchitecturePage() {
  return (
    <>
      <h1 className="text-4xl font-semibold">Architecture</h1>
      <p className="mt-1 max-w-[60ch] text-soft">
        Choose a box to see what it does, or follow a flow step by step. The explanations are in Hinglish.
      </p>
      <ArchitectureMap />
      <h2 className="mt-12 mb-3 text-2xl font-semibold">Progress</h2>
      <ol className="border-t border-line">
        {projectMap.phases.map((phase) => (
          <li key={phase.n} className="grid gap-x-6 border-b border-line py-3 md:grid-cols-[14rem_6rem_1fr_1fr]">
            <h3 className="text-lg font-semibold">
              {phase.n}. {phase.title}
            </h3>
            <p className="font-semibold">{phase.status}</p>
            <p>{phase.built.join(". ")}</p>
            <p className="text-soft">{phase.tech.join(", ")}</p>
          </li>
        ))}
      </ol>
    </>
  );
}

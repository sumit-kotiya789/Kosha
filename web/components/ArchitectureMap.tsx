"use client";

import { useState } from "react";
import { type MapNode, projectMap, SOURCE_URL } from "@/lib/map";
import { Button } from "./ui";

const WIDTH = 1000;
const HEIGHT = 600;
const NODE_WIDTH = 150;
const NODE_HEIGHT = 62;

const { zones, nodes, edges, flows } = projectMap;
const nodeById = new Map(nodes.map((node) => [node.id, node]));

const left = (value: number) => `${(value / WIDTH) * 100}%`;
const top = (value: number) => `${(value / HEIGHT) * 100}%`;

type View = { kind: "node"; id: string } | { kind: "flow"; id: string; step: number };

export function ArchitectureMap() {
  const [view, setView] = useState<View>({ kind: "node", id: "vault" });
  const flow = view.kind === "flow" ? flows.find((item) => item.id === view.id) : undefined;
  const step = view.kind === "flow" ? flow?.steps[view.step] : undefined;
  const node = view.kind === "node" ? nodeById.get(view.id) : undefined;
  const activeNodes = step?.nodes ?? (node ? [node.id] : []);
  const activeEdges = step?.edges ?? [];

  return (
    <>
      <div role="group" aria-label="Flows" className="mt-6 mb-4 flex flex-wrap gap-2">
        {flows.map((item) => (
          <Button key={item.id} tone={item === flow ? "main" : "plain"} aria-pressed={item === flow} onClick={() => setView({ kind: "flow", id: item.id, step: 0 })}>
            {item.name}
          </Button>
        ))}
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div tabIndex={0} role="region" aria-label="Architecture map, scroll sideways on small screens" className="overflow-x-auto rounded-lg border border-line bg-card">
          <div className="relative aspect-[1000/600] min-w-[860px]">
            {zones.map((zone) => (
              <div
                key={zone.name}
                className="absolute rounded-lg bg-zone"
                style={{ left: left(zone.x), top: top(zone.y), width: left(zone.w), height: top(zone.h) }}
              >
                <span className="absolute right-2.5 bottom-1 text-xs text-soft">{zone.name}</span>
              </div>
            ))}
            <Edges active={activeEdges} dimmed={Boolean(flow)} />
            {nodes.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={activeNodes.includes(item.id)}
                onClick={() => setView({ kind: "node", id: item.id })}
                style={{ left: left(item.x), top: top(item.y), width: left(NODE_WIDTH), height: top(NODE_HEIGHT) }}
                className={`absolute -translate-1/2 rounded-md border-[1.5px] bg-card font-head leading-tight hover:border-active aria-pressed:border-active aria-pressed:bg-active-soft ${activeNodes.includes(item.id) || !flow ? "border-soft" : "border-line text-soft"}`}
              >
                {item.name}
                <span className={`block font-sans text-xs font-semibold ${item.status === "done" ? "text-done" : item.status === "building" ? "text-building" : "text-soft"}`}>
                  {item.status}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div aria-live="polite" className="rounded-lg border border-line bg-card p-5 xl:row-span-2">
          {node && <NodeDetails node={node} />}
          {flow && step && view.kind === "flow" && (
            <>
              <h2 className="text-xl font-semibold">{flow.name}</h2>
              <p className="text-sm text-soft">
                Step {view.step + 1} of {flow.steps.length}
              </p>
              <code className="mt-3 block rounded bg-zone px-3 py-2 text-sm wrap-anywhere">{step.call}</code>
              <p className="mt-3">{step.en.text}</p>
              <ul className="mt-3 list-disc pl-5">
                {step.en.state.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Button tone="plain" disabled={view.step === 0} onClick={() => setView({ ...view, step: view.step - 1 })}>
                  Back
                </Button>
                <Button disabled={view.step === flow.steps.length - 1} onClick={() => setView({ ...view, step: view.step + 1 })}>
                  Next
                </Button>
              </div>
            </>
          )}
        </div>
        {node && <NodeExtras node={node} />}
      </div>
    </>
  );
}

function Edges({ active, dimmed }: { active: string[]; dimmed: boolean }) {
  const lines = edges.map((edge) => {
    const from = nodeById.get(edge.from)!;
    const to = nodeById.get(edge.to)!;
    return { ...edge, start: boxEdge(from, to, 2), end: boxEdge(to, from, 8), on: active.includes(edge.id) };
  });
  return (
    <>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" className="absolute inset-0 size-full">
        <defs>
          <marker id="arrow" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M0 0 8 4 0 8z" fill="context-stroke" />
          </marker>
        </defs>
        {lines.map((line) => (
          <line
            key={line.id}
            x1={line.start.x}
            y1={line.start.y}
            x2={line.end.x}
            y2={line.end.y}
            markerEnd="url(#arrow)"
            className={line.on ? "flowing stroke-active stroke-3" : dimmed ? "stroke-line stroke-[1.5]" : "stroke-soft stroke-[1.5]"}
          />
        ))}
      </svg>
      {lines.map((line) => (
        <span
          key={line.id}
          style={{ left: left((line.start.x + line.end.x) / 2), top: top((line.start.y + line.end.y) / 2) }}
          className={`absolute -translate-1/2 rounded-sm bg-card px-1 text-xs whitespace-nowrap ${line.on ? "font-semibold text-active" : "text-soft"}`}
        >
          {line.label}
        </span>
      ))}
    </>
  );
}

function boxEdge(from: MapNode, to: MapNode, gap: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const scale = Math.min(NODE_WIDTH / 2 / Math.abs(dx), NODE_HEIGHT / 2 / Math.abs(dy)) + gap / Math.hypot(dx, dy);
  return { x: from.x + dx * scale, y: from.y + dy * scale };
}

function NodeDetails({ node }: { node: MapNode }) {
  const rows = [
    ["What it is", node.en.what],
    ["Why it is needed", node.en.why],
    ["Technology", `${node.en.tech.used}. ${node.en.tech.why}`],
    ["Not chosen", node.en.tech.rejected],
  ];
  return (
    <>
      <h2 className="text-xl font-semibold">{node.name}</h2>
      <dl>
        {rows.map(([label, text]) => (
          <div key={label} className="mt-3">
            <dt className="text-sm font-semibold text-soft">{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function NodeExtras({ node }: { node: MapNode }) {
  return (
    <div className="grid gap-x-8 gap-y-5 rounded-lg border border-line bg-card p-5 md:grid-cols-2">
      <div>
        <h3 className="text-lg font-semibold">{node.en.q}</h3>
        <p className="mt-1">{node.en.a}</p>
      </div>
      <div>
        <h3 className="text-lg font-semibold">Source files</h3>
        <ul className="mt-1">
          {node.files.map((file) => (
            <li key={file}>
              <a href={`${SOURCE_URL}/blob/main/${file}`} target="_blank" rel="noreferrer" className="inline-flex items-center py-1 font-mono text-sm underline wrap-anywhere max-md:min-h-11">
                {file}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

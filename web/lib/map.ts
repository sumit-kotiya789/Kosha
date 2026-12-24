import "../../docs/learn/architecture.js";

type Status = "pending" | "building" | "done";

export type MapNode = {
  id: string;
  name: string;
  x: number;
  y: number;
  status: Status;
  phase: number;
  kya: string;
  kyun: string;
  tech: { used: string; why: string; rejected: string };
  files: string[];
  q: string;
  a: string;
};

type ProjectMap = {
  zones: { name: string; x: number; y: number; w: number; h: number }[];
  nodes: MapNode[];
  edges: { id: string; from: string; to: string; label: string }[];
  flows: { id: string; name: string; steps: { nodes: string[]; edges: string[]; call: string; text: string; state: string[] }[] }[];
  phases: { n: number; title: string; status: Status; built: string[]; tech: string[] }[];
};

export const projectMap = (globalThis as unknown as { KOSHA_MAP: ProjectMap }).KOSHA_MAP;

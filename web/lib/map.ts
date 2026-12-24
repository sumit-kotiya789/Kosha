import "../../docs/learn/architecture.js";

type Status = "pending" | "building" | "done";

export type MapNode = {
  id: string;
  name: string;
  x: number;
  y: number;
  status: Status;
  files: string[];
  en: { what: string; why: string; tech: { used: string; why: string; rejected: string }; q: string; a: string };
};

type ProjectMap = {
  zones: { name: string; x: number; y: number; w: number; h: number }[];
  nodes: MapNode[];
  edges: { id: string; from: string; to: string; label: string }[];
  flows: { id: string; name: string; steps: { nodes: string[]; edges: string[]; call: string; en: { text: string; state: string[] } }[] }[];
  phases: { n: number; status: Status; en: { title: string; built: string[]; tech: string[] } }[];
};

export const SOURCE_URL = "https://github.com/sumit-kotiya789/Kosha";

export const projectMap = (globalThis as unknown as { KOSHA_MAP: ProjectMap }).KOSHA_MAP;

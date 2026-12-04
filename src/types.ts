// src/types.ts

export interface CodeWalkthroughSettings {
  defaultSpeedMs: number;
  autoLoop: boolean;
  showLineNumbers: boolean;
  compactMode: boolean;
}

export type CellValue = string | number | boolean | null;

export interface ArrayVisual {
  name?: string;
  values: CellValue[];
  pointers?: Record<string, number>;
  highlight?: number[];
  found?: number[];
  swapped?: number[];
  dimmed?: number[];
}

export interface StackVisual {
  name?: string;
  items: CellValue[];
  highlightTop?: boolean;
  action?: string;
}

export interface QueueVisual {
  name?: string;
  items: CellValue[];
  action?: string;
}

export interface LinkedListVisual {
  name?: string;
  nodes: CellValue[];
  pointers?: Record<string, number>;
  highlight?: number[];
  found?: number[];
  reversed?: boolean;
}

export type GraphNodeState = "default" | "current" | "visited" | "queued" | "path";
export type GraphEdgeState = "default" | "active" | "visited" | "path";

export interface GraphNode {
  id: string;
  label?: string;
  x: number;
  y: number;
  state?: GraphNodeState;
}

export interface GraphEdge {
  from: string;
  to: string;
  weight?: string | number;
  state?: GraphEdgeState;
}

export interface GraphVisual {
  name?: string;
  directed?: boolean;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface WalkthroughStep {
  lines: number[];
  badge?: string;
  note?: string;
  vars?: Record<string, unknown>;
  output?: string[];
  array?: ArrayVisual;
  arrays?: ArrayVisual[];
  stack?: StackVisual;
  queue?: QueueVisual;
  linkedList?: LinkedListVisual;
  graph?: GraphVisual;
}

export interface WalkthroughSpec {
  title: string;
  lang: string;
  speedMs?: number;
  codeLines: string[];
  steps: WalkthroughStep[];
}

export interface ParseResult {
  spec?: WalkthroughSpec;
  error?: string;
}

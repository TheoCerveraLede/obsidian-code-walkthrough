// src/parser.ts
import { parseYaml } from "obsidian";
import type {
  ArrayVisual,
  CellValue,
  GraphEdge,
  GraphEdgeState,
  GraphNode,
  GraphNodeState,
  GraphVisual,
  LinkedListVisual,
  ParseResult,
  QueueVisual,
  StackVisual,
  WalkthroughSpec,
  WalkthroughStep,
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asCellValue(value: unknown): CellValue {
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    value === null
  ) {
    return value;
  }
  return JSON.stringify(value);
}

function asCellArray(value: unknown): CellValue[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map(asCellValue);
}

function asNumberArray(value: unknown): number[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const nums = value.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  return nums.length > 0 ? nums : undefined;
}

function asPointers(value: unknown): Record<string, number> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === "number" && Number.isFinite(v)) {
      result[k] = v;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function parseLinesSpec(rawStep: Record<string, unknown>): number[] {
  const lines: number[] = [];
  const pushUnique = (n: number): void => {
    if (Number.isInteger(n) && n > 0 && !lines.includes(n)) {
      lines.push(n);
    }
  };

  const addLineToken = (token: unknown): void => {
    if (typeof token === "number") {
      pushUnique(token);
      return;
    }
    if (typeof token === "string") {
      const parts = token.split(",").map((p) => p.trim());
      for (const part of parts) {
        const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(part);
        if (rangeMatch) {
          const start = Number.parseInt(rangeMatch[1], 10);
          const end = Number.parseInt(rangeMatch[2], 10);
          const lo = Math.min(start, end);
          const hi = Math.max(start, end);
          for (let i = lo; i <= hi; i++) {
            pushUnique(i);
          }
        } else {
          const parsed = Number.parseInt(part, 10);
          if (!Number.isNaN(parsed)) {
            pushUnique(parsed);
          }
        }
      }
    }
  };

  if (rawStep.line !== undefined) {
    addLineToken(rawStep.line);
  }
  if (Array.isArray(rawStep.lines)) {
    for (const item of rawStep.lines) {
      addLineToken(item);
    }
  } else if (rawStep.lines !== undefined) {
    addLineToken(rawStep.lines);
  }

  return lines;
}

function parseArrayVisual(raw: unknown): ArrayVisual | undefined {
  if (!isRecord(raw) || !Array.isArray(raw.values)) {
    return undefined;
  }
  return {
    name: typeof raw.name === "string" ? raw.name : undefined,
    values: asCellArray(raw.values),
    pointers: asPointers(raw.pointers),
    highlight: asNumberArray(raw.highlight),
    found: asNumberArray(raw.found),
    swapped: asNumberArray(raw.swapped),
    dimmed: asNumberArray(raw.dimmed),
  };
}

function parseStackVisual(raw: unknown): StackVisual | undefined {
  if (!isRecord(raw) || !Array.isArray(raw.items)) {
    return undefined;
  }
  return {
    name: typeof raw.name === "string" ? raw.name : undefined,
    items: asCellArray(raw.items),
    highlightTop: typeof raw.highlightTop === "boolean" ? raw.highlightTop : undefined,
    action: typeof raw.action === "string" ? raw.action : undefined,
  };
}

function parseQueueVisual(raw: unknown): QueueVisual | undefined {
  if (!isRecord(raw) || !Array.isArray(raw.items)) {
    return undefined;
  }
  return {
    name: typeof raw.name === "string" ? raw.name : undefined,
    items: asCellArray(raw.items),
    action: typeof raw.action === "string" ? raw.action : undefined,
  };
}

function parseLinkedListVisual(raw: unknown): LinkedListVisual | undefined {
  if (!isRecord(raw) || !Array.isArray(raw.nodes)) {
    return undefined;
  }
  return {
    name: typeof raw.name === "string" ? raw.name : undefined,
    nodes: asCellArray(raw.nodes),
    pointers: asPointers(raw.pointers),
    highlight: asNumberArray(raw.highlight),
    found: asNumberArray(raw.found),
    reversed: typeof raw.reversed === "boolean" ? raw.reversed : undefined,
  };
}

const VALID_NODE_STATES = new Set<GraphNodeState>([
  "default",
  "current",
  "visited",
  "queued",
  "path",
]);

const VALID_EDGE_STATES = new Set<GraphEdgeState>([
  "default",
  "active",
  "visited",
  "path",
]);

function parseGraphVisual(raw: unknown): GraphVisual | undefined {
  if (!isRecord(raw) || !Array.isArray(raw.nodes)) {
    return undefined;
  }

  const nodes: GraphNode[] = [];
  for (const item of raw.nodes) {
    if (!isRecord(item) || typeof item.id !== "string") {
      continue;
    }
    const x = typeof item.x === "number" && Number.isFinite(item.x) ? item.x : 50;
    const y = typeof item.y === "number" && Number.isFinite(item.y) ? item.y : 50;
    const rawState = typeof item.state === "string" ? item.state : "default";
    const state: GraphNodeState = VALID_NODE_STATES.has(rawState as GraphNodeState)
      ? (rawState as GraphNodeState)
      : "default";

    nodes.push({
      id: item.id,
      label: typeof item.label === "string" ? item.label : item.id,
      x,
      y,
      state,
    });
  }

  const edges: GraphEdge[] = [];
  if (Array.isArray(raw.edges)) {
    for (const item of raw.edges) {
      if (!isRecord(item) || typeof item.from !== "string" || typeof item.to !== "string") {
        continue;
      }
      const rawState = typeof item.state === "string" ? item.state : "default";
      const state: GraphEdgeState = VALID_EDGE_STATES.has(rawState as GraphEdgeState)
        ? (rawState as GraphEdgeState)
        : "default";
      const weight =
        typeof item.weight === "number" || typeof item.weight === "string"
          ? item.weight
          : undefined;

      edges.push({
        from: item.from,
        to: item.to,
        weight,
        state,
      });
    }
  }

  return {
    name: typeof raw.name === "string" ? raw.name : undefined,
    directed: typeof raw.directed === "boolean" ? raw.directed : false,
    nodes,
    edges,
  };
}

function parseStep(raw: unknown): WalkthroughStep | null {
  if (!isRecord(raw)) {
    return null;
  }

  const lines = parseLinesSpec(raw);

  let output: string[] | undefined;
  if (typeof raw.output === "string") {
    output = [raw.output];
  } else if (Array.isArray(raw.output)) {
    output = raw.output.map((entry) => formatValue(entry));
  }

  let arrays: ArrayVisual[] | undefined;
  if (Array.isArray(raw.arrays)) {
    const parsedArrays = raw.arrays
      .map(parseArrayVisual)
      .filter((item): item is ArrayVisual => item !== undefined);
    if (parsedArrays.length > 0) {
      arrays = parsedArrays;
    }
  }

  const vars = isRecord(raw.vars) ? raw.vars : undefined;

  return {
    lines,
    badge: typeof raw.badge === "string" ? raw.badge : undefined,
    note: typeof raw.note === "string" ? raw.note : undefined,
    vars,
    output,
    array: parseArrayVisual(raw.array),
    arrays,
    stack: parseStackVisual(raw.stack),
    queue: parseQueueVisual(raw.queue),
    linkedList: parseLinkedListVisual(raw.linkedList ?? raw.list),
    graph: parseGraphVisual(raw.graph),
  };
}

/**
 * Formats an arbitrary step variable or console value into a compact readable string.
 */
export function formatValue(value: unknown): string {
  if (value === undefined) {
    return "undefined";
  }
  if (value === null) {
    return "null";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(formatValue).join(", ")}]`;
  }
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return "[Object]";
    }
  }
  return String(value);
}

/**
 * Parses a ```walkthrough fenced code block into header metadata, code lines, and steps.
 */
export function parseWalkthroughBlock(source: string): ParseResult {
  const normalized = source.replace(/\r\n/g, "\n");
  const codeMarker = /^---code---\s*$/m;
  const stepsMarker = /^---steps---\s*$/m;

  const codeMatch = codeMarker.exec(normalized);
  if (!codeMatch) {
    return {
      error: "Missing `---code---` section delimiter. Expected `---code---` followed by `---steps---`.",
    };
  }

  const afterCodeStart = codeMatch.index + codeMatch[0].length;
  const restAfterCode = normalized.slice(afterCodeStart);
  const stepsMatch = stepsMarker.exec(restAfterCode);
  if (!stepsMatch) {
    return {
      error: "Missing `---steps---` section delimiter after `---code---`.",
    };
  }

  const headerRaw = normalized.slice(0, codeMatch.index).trim();
  const codeRaw = restAfterCode
    .slice(0, stepsMatch.index)
    .replace(/^\n+/, "")
    .replace(/\n+$/, "");
  const stepsRaw = restAfterCode.slice(stepsMatch.index + stepsMatch[0].length).trim();

  if (!codeRaw) {
    return { error: "The `---code---` section is empty." };
  }
  if (!stepsRaw) {
    return { error: "The `---steps---` section is empty." };
  }

  let headerMeta: Record<string, unknown> = {};
  if (headerRaw) {
    try {
      const parsedHeader: unknown = parseYaml(headerRaw);
      if (isRecord(parsedHeader)) {
        headerMeta = parsedHeader;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { error: `Invalid YAML in header metadata: ${msg}` };
    }
  }

  let parsedStepsRaw: unknown;
  try {
    parsedStepsRaw = parseYaml(stepsRaw);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { error: `Invalid YAML in ---steps---: ${msg}` };
  }

  if (!Array.isArray(parsedStepsRaw) || parsedStepsRaw.length === 0) {
    return { error: "The `---steps---` section must be a non-empty YAML list." };
  }

  const steps: WalkthroughStep[] = [];
  for (let i = 0; i < parsedStepsRaw.length; i++) {
    const step = parseStep(parsedStepsRaw[i]);
    if (!step) {
      return { error: `Step #${i + 1} is not a valid YAML object.` };
    }
    steps.push(step);
  }

  const title =
    typeof headerMeta.title === "string" && headerMeta.title.trim()
      ? headerMeta.title.trim()
      : "Code Walkthrough";
  const lang =
    typeof headerMeta.lang === "string" && headerMeta.lang.trim()
      ? headerMeta.lang.trim()
      : "code";
  const speedMs =
    typeof headerMeta.speed === "number" && headerMeta.speed >= 200
      ? headerMeta.speed
      : undefined;

  const spec: WalkthroughSpec = {
    title,
    lang,
    speedMs,
    codeLines: codeRaw.split("\n"),
    steps,
  };

  return { spec };
}

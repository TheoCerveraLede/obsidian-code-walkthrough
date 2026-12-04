// src/visualizers.ts
import type {
  ArrayVisual,
  CellValue,
  GraphEdge,
  GraphNode,
  GraphVisual,
  LinkedListVisual,
  QueueVisual,
  StackVisual,
  WalkthroughStep,
} from "./types";

const SVG_NS = "http://www.w3.org/2000/svg";

function formatCellText(value: CellValue): string {
  if (value === null) {
    return "null";
  }
  return String(value);
}

function createSectionShell(
  container: HTMLElement,
  title: string,
  badgeText?: string,
  extraCls?: string
): HTMLElement {
  const section = container.createDiv({
    cls: extraCls ? `cw-viz-block ${extraCls}` : "cw-viz-block",
  });
  const header = section.createDiv({ cls: "cw-viz-header" });
  header.createSpan({ cls: "cw-viz-title", text: title });
  if (badgeText) {
    header.createSpan({ cls: "cw-viz-action-badge", text: badgeText });
  }
  return section;
}

function buildPointerColorMap(pointers?: Record<string, number>): Map<string, number> {
  const colorMap = new Map<string, number>();
  if (!pointers) {
    return colorMap;
  }
  let idx = 0;
  for (const name of Object.keys(pointers)) {
    colorMap.set(name, idx % 4);
    idx++;
  }
  return colorMap;
}

function groupPointersByIndex(
  pointers: Record<string, number> | undefined,
  length: number
): { byIndex: Map<number, string[]>; external: Array<{ name: string; index: number }> } {
  const byIndex = new Map<number, string[]>();
  const external: Array<{ name: string; index: number }> = [];

  if (!pointers) {
    return { byIndex, external };
  }

  for (const [name, idx] of Object.entries(pointers)) {
    if (idx >= 0 && idx < length) {
      const list = byIndex.get(idx) ?? [];
      list.push(name);
      byIndex.set(idx, list);
    } else {
      external.push({ name, index: idx });
    }
  }

  return { byIndex, external };
}

/**
 * Renders an indexed array track with stacked pointer labels, state highlights, and indices.
 */
export function renderArrayVisual(container: HTMLElement, visual: ArrayVisual): void {
  const label = visual.name ? `Array: ${visual.name}` : "Array";
  const section = createSectionShell(container, label);

  const highlightSet = new Set(visual.highlight ?? []);
  const foundSet = new Set(visual.found ?? []);
  const swappedSet = new Set(visual.swapped ?? []);
  const dimmedSet = new Set(visual.dimmed ?? []);
  const ptrColors = buildPointerColorMap(visual.pointers);
  const { byIndex, external } = groupPointersByIndex(visual.pointers, visual.values.length);

  if (external.length > 0) {
    const extRow = section.createDiv({ cls: "cw-ptr-external-row" });
    for (const item of external) {
      extRow.createSpan({
        cls: "cw-ptr-pill is-external",
        text: `${item.name} → ${item.index < 0 ? "null (-1)" : String(item.index)}`,
      });
    }
  }

  const track = section.createDiv({ cls: "cw-array-track" });
  if (visual.values.length === 0) {
    track.createSpan({ cls: "cw-empty-label", text: "(empty)" });
    return;
  }

  visual.values.forEach((val, idx) => {
    const slot = track.createDiv({ cls: "cw-array-slot" });

    const ptrSlot = slot.createDiv({ cls: "cw-ptr-slot" });
    const ptrNames = byIndex.get(idx);
    if (ptrNames && ptrNames.length > 0) {
      for (const ptrName of ptrNames) {
        const colorIdx = ptrColors.get(ptrName) ?? 0;
        ptrSlot.createSpan({ cls: `cw-ptr-pill cw-ptr-color-${colorIdx}`, text: ptrName });
      }
      ptrSlot.createSpan({ cls: "cw-ptr-arrow", text: "↓" });
    }

    const cellClasses = ["cw-array-cell"];
    if (foundSet.has(idx)) {
      cellClasses.push("is-found");
    } else if (swappedSet.has(idx)) {
      cellClasses.push("is-swapped");
    } else if (highlightSet.has(idx)) {
      cellClasses.push("is-highlight");
    } else if (dimmedSet.has(idx)) {
      cellClasses.push("is-dimmed");
    }

    slot.createDiv({
      cls: cellClasses.join(" "),
      text: formatCellText(val),
    });

    slot.createDiv({
      cls: "cw-array-index",
      text: String(idx),
    });
  });
}

/**
 * Renders a vertical LIFO Stack container with the top item first.
 */
export function renderStackVisual(container: HTMLElement, visual: StackVisual): void {
  const label = visual.name ? `Stack: ${visual.name}` : "Stack";
  const section = createSectionShell(container, label, visual.action);

  const bucket = section.createDiv({ cls: "cw-stack-bucket" });
  if (visual.items.length === 0) {
    bucket.createDiv({ cls: "cw-empty-label", text: "(empty stack)" });
    return;
  }

  // Render from top (last element) down to bottom (index 0)
  for (let i = visual.items.length - 1; i >= 0; i--) {
    const isTop = i === visual.items.length - 1;
    const cls = ["cw-stack-item"];
    if (isTop) {
      cls.push("is-top");
      if (visual.highlightTop !== false) {
        cls.push("is-highlight");
      }
    }
    const row = bucket.createDiv({ cls: cls.join(" ") });
    row.createSpan({ cls: "cw-stack-val", text: formatCellText(visual.items[i]) });
    if (isTop) {
      row.createSpan({ cls: "cw-stack-tag", text: "TOP" });
    }
  }
}

/**
 * Renders a horizontal FIFO Queue track with FRONT and BACK indicators.
 */
export function renderQueueVisual(container: HTMLElement, visual: QueueVisual): void {
  const label = visual.name ? `Queue: ${visual.name}` : "Queue";
  const section = createSectionShell(container, label, visual.action);

  const wrapper = section.createDiv({ cls: "cw-queue-wrapper" });
  wrapper.createSpan({ cls: "cw-queue-end-tag", text: "FRONT" });

  const pipe = wrapper.createDiv({ cls: "cw-queue-pipe" });
  if (visual.items.length === 0) {
    pipe.createSpan({ cls: "cw-empty-label", text: "(empty)" });
  } else {
    visual.items.forEach((item, idx) => {
      const cell = pipe.createDiv({
        cls: idx === 0 ? "cw-queue-item is-front" : "cw-queue-item",
        text: formatCellText(item),
      });
      cell.setAttr("aria-label", `Queue position ${idx}`);
    });
  }

  wrapper.createSpan({ cls: "cw-queue-end-tag", text: "BACK" });
}

/**
 * Renders a Linked List node chain with pointer labels, directional arrows, and null terminator.
 */
export function renderLinkedListVisual(container: HTMLElement, visual: LinkedListVisual): void {
  const label = visual.name ? `Linked List: ${visual.name}` : "Linked List";
  const section = createSectionShell(container, label);

  const highlightSet = new Set(visual.highlight ?? []);
  const foundSet = new Set(visual.found ?? []);
  const ptrColors = buildPointerColorMap(visual.pointers);
  const { byIndex, external } = groupPointersByIndex(visual.pointers, visual.nodes.length);

  if (external.length > 0) {
    const extRow = section.createDiv({ cls: "cw-ptr-external-row" });
    for (const item of external) {
      extRow.createSpan({
        cls: "cw-ptr-pill is-external",
        text: `${item.name} → null`,
      });
    }
  }

  const chain = section.createDiv({ cls: "cw-ll-chain" });
  if (visual.nodes.length === 0) {
    chain.createSpan({ cls: "cw-ll-null", text: "null" });
    return;
  }

  if (visual.reversed) {
    chain.createSpan({ cls: "cw-ll-null", text: "null" });
    chain.createSpan({ cls: "cw-ll-arrow", text: "←" });
  }

  visual.nodes.forEach((val, idx) => {
    const col = chain.createDiv({ cls: "cw-ll-col" });

    const ptrSlot = col.createDiv({ cls: "cw-ptr-slot" });
    const ptrNames = byIndex.get(idx);
    if (ptrNames && ptrNames.length > 0) {
      for (const ptrName of ptrNames) {
        const colorIdx = ptrColors.get(ptrName) ?? 0;
        ptrSlot.createSpan({ cls: `cw-ptr-pill cw-ptr-color-${colorIdx}`, text: ptrName });
      }
      ptrSlot.createSpan({ cls: "cw-ptr-arrow", text: "↓" });
    }

    const nodeClasses = ["cw-ll-node"];
    if (foundSet.has(idx)) {
      nodeClasses.push("is-found");
    } else if (highlightSet.has(idx)) {
      nodeClasses.push("is-highlight");
    }

    const nodeBox = col.createDiv({ cls: nodeClasses.join(" ") });
    nodeBox.createSpan({ cls: "cw-ll-val", text: formatCellText(val) });
    nodeBox.createSpan({ cls: "cw-ll-next", text: "•" });

    if (idx < visual.nodes.length - 1) {
      chain.createSpan({
        cls: "cw-ll-arrow",
        text: visual.reversed ? "←" : "→",
      });
    }
  });

  if (!visual.reversed) {
    chain.createSpan({ cls: "cw-ll-arrow", text: "→" });
    chain.createSpan({ cls: "cw-ll-null", text: "null" });
  }
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

function renderGraphEdge(
  svg: SVGSVGElement,
  edge: GraphEdge,
  nodeMap: Map<string, GraphNode>,
  directed: boolean,
  markerSuffix: string
): void {
  const fromNode = nodeMap.get(edge.from);
  const toNode = nodeMap.get(edge.to);
  if (!fromNode || !toNode) {
    return;
  }

  const dx = toNode.x - fromNode.x;
  const dy = toNode.y - fromNode.y;
  const dist = Math.hypot(dx, dy) || 1;
  const radius = 21;

  const x1 = fromNode.x + (dx / dist) * radius;
  const y1 = fromNode.y + (dy / dist) * radius;
  const x2 = toNode.x - (dx / dist) * (directed ? radius + 5 : radius);
  const y2 = toNode.y - (dy / dist) * (directed ? radius + 5 : radius);

  const edgeState = edge.state ?? "default";
  const line = svgEl("line", {
    x1: x1.toFixed(1),
    y1: y1.toFixed(1),
    x2: x2.toFixed(1),
    y2: y2.toFixed(1),
    class: `cw-graph-edge is-${edgeState}`,
  });

  if (directed) {
    line.setAttribute("marker-end", `url(#cw-arrow-${edgeState}-${markerSuffix})`);
  }
  svg.appendChild(line);

  if (edge.weight !== undefined) {
    const mx = (fromNode.x + toNode.x) / 2;
    const my = (fromNode.y + toNode.y) / 2;
    const badge = svgEl("rect", {
      x: (mx - 12).toFixed(1),
      y: (my - 9).toFixed(1),
      width: 24,
      height: 18,
      rx: 5,
      class: "cw-graph-weight-bg",
    });
    const label = svgEl("text", {
      x: mx.toFixed(1),
      y: (my + 4).toFixed(1),
      "text-anchor": "middle",
      class: "cw-graph-weight-text",
    });
    label.textContent = String(edge.weight);
    svg.appendChild(badge);
    svg.appendChild(label);
  }
}

let graphIdCounter = 0;

/**
 * Renders an SVG graph visualization with state-colored nodes, edges, optional weights, and legend.
 */
export function renderGraphVisual(container: HTMLElement, visual: GraphVisual): void {
  const label = visual.name ? `Graph: ${visual.name}` : "Graph";
  const section = createSectionShell(container, label);

  const markerSuffix = String(++graphIdCounter);
  const directed = Boolean(visual.directed);

  const svgWrap = section.createDiv({ cls: "cw-graph-wrap" });
  const svg = svgEl("svg", {
    viewBox: "0 0 420 220",
    class: "cw-graph-svg",
    role: "img",
    "aria-label": label,
  });

  if (directed) {
    const defs = svgEl("defs", {});
    const states = ["default", "active", "visited", "path"] as const;
    for (const state of states) {
      const marker = svgEl("marker", {
        id: `cw-arrow-${state}-${markerSuffix}`,
        viewBox: "0 0 10 10",
        refX: 8,
        refY: 5,
        markerWidth: 6,
        markerHeight: 6,
        orient: "auto-start-reverse",
      });
      const path = svgEl("path", {
        d: "M 0 1.5 L 9 5 L 0 8.5 z",
        class: `cw-graph-arrowhead is-${state}`,
      });
      marker.appendChild(path);
      defs.appendChild(marker);
    }
    svg.appendChild(defs);
  }

  const nodeMap = new Map<string, GraphNode>();
  for (const node of visual.nodes) {
    nodeMap.set(node.id, node);
  }

  for (const edge of visual.edges) {
    renderGraphEdge(svg, edge, nodeMap, directed, markerSuffix);
  }

  for (const node of visual.nodes) {
    const group = svgEl("g", {
      class: `cw-graph-node is-${node.state ?? "default"}`,
    });
    const circle = svgEl("circle", {
      cx: node.x,
      cy: node.y,
      r: 20,
      class: "cw-graph-circle",
    });
    const text = svgEl("text", {
      x: node.x,
      y: node.y + 4.5,
      "text-anchor": "middle",
      class: "cw-graph-label",
    });
    text.textContent = node.label ?? node.id;

    group.appendChild(circle);
    group.appendChild(text);
    svg.appendChild(group);
  }

  svgWrap.appendChild(svg);

  const legend = section.createDiv({ cls: "cw-graph-legend" });
  const items: Array<{ cls: string; text: string }> = [
    { cls: "is-current", text: "Current" },
    { cls: "is-queued", text: "Queued" },
    { cls: "is-visited", text: "Visited" },
    { cls: "is-path", text: "Path" },
  ];
  for (const item of items) {
    const chip = legend.createSpan({ cls: "cw-legend-item" });
    chip.createSpan({ cls: `cw-legend-dot ${item.cls}` });
    chip.createSpan({ text: item.text });
  }
}

/**
 * Renders all data structures defined on a given WalkthroughStep. Returns true if any were rendered.
 */
export function renderStepVisuals(container: HTMLElement, step: WalkthroughStep): boolean {
  let rendered = false;

  if (step.graph) {
    renderGraphVisual(container, step.graph);
    rendered = true;
  }
  if (step.array) {
    renderArrayVisual(container, step.array);
    rendered = true;
  }
  if (step.arrays) {
    for (const arr of step.arrays) {
      renderArrayVisual(container, arr);
      rendered = true;
    }
  }
  if (step.linkedList) {
    renderLinkedListVisual(container, step.linkedList);
    rendered = true;
  }
  if (step.stack) {
    renderStackVisual(container, step.stack);
    rendered = true;
  }
  if (step.queue) {
    renderQueueVisual(container, step.queue);
    rendered = true;
  }

  return rendered;
}

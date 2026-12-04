"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => CodeWalkthroughPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian4 = require("obsidian");

// src/aiPrompt.ts
function buildAiWalkthroughPrompt(selectedCode) {
  const codeBlock = selectedCode && selectedCode.trim().length > 0 ? selectedCode.trim() : "[PASTE YOUR CODE HERE]";
  return [
    "Explain the following code by generating a single Obsidian ```walkthrough fenced code block.",
    "",
    "Strict format rules:",
    "1. Use this exact 3-part layout:",
    "```walkthrough",
    "lang: <language id, e.g. python, typescript, c, rust, go, java, sql, bash>",
    "title: <short descriptive title>",
    "---code---",
    "<exact source code cleanly indented, 1-indexed lines>",
    "---steps---",
    '- line: <1-based line number, range like "4-6", or use lines: [2, 5]>',
    "  badge: <1-3 word phase tag>",
    "  vars: { key: value }",
    "  note: <concise 1-2 sentence explanation of why this step matters>",
    "```",
    "2. Ensure `---steps---` is valid YAML:",
    '   - Always wrap strings containing `: `, `[`, `]`, `{`, `}`, `#`, arrows, or quotes in double quotes (e.g. `note: "x: 10"`).',
    '3. Add `output: ["line"]` only on steps that print or return a visible result.',
    "4. Add ONLY the visualizers that genuinely clarify the algorithm:",
    "   - `array: { name: arr, values: [...], pointers: { l: 0 }, highlight: [1], found: [2], swapped: [0, 1], dimmed: [3] }`",
    '   - `stack: { name: s, items: [...], action: "push x" }`',
    '   - `queue: { name: q, items: [...], action: "enqueue x" }`',
    "   - `linkedList: { name: list, nodes: [...], pointers: { prev: -1, curr: 0 }, highlight: [0], found: [1], reversed: false }`",
    "   - `graph: { name: g, directed: true, nodes: [{ id: A, x: 60, y: 110, state: current }], edges: [{ from: A, to: B, weight: 2, state: active }] }`",
    "     (Valid node states: default, current, visited, queued, path. Keep x in 35..385 and y in 30..190.)",
    "5. Output ONLY the ```walkthrough block so I can paste it directly into Obsidian.",
    "",
    "Code to explain:",
    "```",
    codeBlock,
    "```"
  ].join("\n");
}

// src/parser.ts
var import_obsidian = require("obsidian");
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function asCellValue(value) {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || value === null) {
    return value;
  }
  return JSON.stringify(value);
}
function asCellArray(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map(asCellValue);
}
function asNumberArray(value) {
  if (!Array.isArray(value)) {
    return void 0;
  }
  const nums = value.filter((v) => typeof v === "number" && Number.isFinite(v));
  return nums.length > 0 ? nums : void 0;
}
function asPointers(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const result = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === "number" && Number.isFinite(v)) {
      result[k] = v;
    }
  }
  return Object.keys(result).length > 0 ? result : void 0;
}
function parseLinesSpec(rawStep) {
  const lines = [];
  const pushUnique = (n) => {
    if (Number.isInteger(n) && n > 0 && !lines.includes(n)) {
      lines.push(n);
    }
  };
  const addLineToken = (token) => {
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
  if (rawStep.line !== void 0) {
    addLineToken(rawStep.line);
  }
  if (Array.isArray(rawStep.lines)) {
    for (const item of rawStep.lines) {
      addLineToken(item);
    }
  } else if (rawStep.lines !== void 0) {
    addLineToken(rawStep.lines);
  }
  return lines;
}
function parseArrayVisual(raw) {
  if (!isRecord(raw) || !Array.isArray(raw.values)) {
    return void 0;
  }
  return {
    name: typeof raw.name === "string" ? raw.name : void 0,
    values: asCellArray(raw.values),
    pointers: asPointers(raw.pointers),
    highlight: asNumberArray(raw.highlight),
    found: asNumberArray(raw.found),
    swapped: asNumberArray(raw.swapped),
    dimmed: asNumberArray(raw.dimmed)
  };
}
function parseStackVisual(raw) {
  if (!isRecord(raw) || !Array.isArray(raw.items)) {
    return void 0;
  }
  return {
    name: typeof raw.name === "string" ? raw.name : void 0,
    items: asCellArray(raw.items),
    highlightTop: typeof raw.highlightTop === "boolean" ? raw.highlightTop : void 0,
    action: typeof raw.action === "string" ? raw.action : void 0
  };
}
function parseQueueVisual(raw) {
  if (!isRecord(raw) || !Array.isArray(raw.items)) {
    return void 0;
  }
  return {
    name: typeof raw.name === "string" ? raw.name : void 0,
    items: asCellArray(raw.items),
    action: typeof raw.action === "string" ? raw.action : void 0
  };
}
function parseLinkedListVisual(raw) {
  if (!isRecord(raw) || !Array.isArray(raw.nodes)) {
    return void 0;
  }
  return {
    name: typeof raw.name === "string" ? raw.name : void 0,
    nodes: asCellArray(raw.nodes),
    pointers: asPointers(raw.pointers),
    highlight: asNumberArray(raw.highlight),
    found: asNumberArray(raw.found),
    reversed: typeof raw.reversed === "boolean" ? raw.reversed : void 0
  };
}
var VALID_NODE_STATES = /* @__PURE__ */ new Set([
  "default",
  "current",
  "visited",
  "queued",
  "path"
]);
var VALID_EDGE_STATES = /* @__PURE__ */ new Set([
  "default",
  "active",
  "visited",
  "path"
]);
function parseGraphVisual(raw) {
  if (!isRecord(raw) || !Array.isArray(raw.nodes)) {
    return void 0;
  }
  const nodes = [];
  for (const item of raw.nodes) {
    if (!isRecord(item) || typeof item.id !== "string") {
      continue;
    }
    const x = typeof item.x === "number" && Number.isFinite(item.x) ? item.x : 50;
    const y = typeof item.y === "number" && Number.isFinite(item.y) ? item.y : 50;
    const rawState = typeof item.state === "string" ? item.state : "default";
    const state = VALID_NODE_STATES.has(rawState) ? rawState : "default";
    nodes.push({
      id: item.id,
      label: typeof item.label === "string" ? item.label : item.id,
      x,
      y,
      state
    });
  }
  const edges = [];
  if (Array.isArray(raw.edges)) {
    for (const item of raw.edges) {
      if (!isRecord(item) || typeof item.from !== "string" || typeof item.to !== "string") {
        continue;
      }
      const rawState = typeof item.state === "string" ? item.state : "default";
      const state = VALID_EDGE_STATES.has(rawState) ? rawState : "default";
      const weight = typeof item.weight === "number" || typeof item.weight === "string" ? item.weight : void 0;
      edges.push({
        from: item.from,
        to: item.to,
        weight,
        state
      });
    }
  }
  return {
    name: typeof raw.name === "string" ? raw.name : void 0,
    directed: typeof raw.directed === "boolean" ? raw.directed : false,
    nodes,
    edges
  };
}
function parseStep(raw) {
  if (!isRecord(raw)) {
    return null;
  }
  const lines = parseLinesSpec(raw);
  let output;
  if (typeof raw.output === "string") {
    output = [raw.output];
  } else if (Array.isArray(raw.output)) {
    output = raw.output.map((entry) => formatValue(entry));
  }
  let arrays;
  if (Array.isArray(raw.arrays)) {
    const parsedArrays = raw.arrays.map(parseArrayVisual).filter((item) => item !== void 0);
    if (parsedArrays.length > 0) {
      arrays = parsedArrays;
    }
  }
  const vars = isRecord(raw.vars) ? raw.vars : void 0;
  return {
    lines,
    badge: typeof raw.badge === "string" ? raw.badge : void 0,
    note: typeof raw.note === "string" ? raw.note : void 0,
    vars,
    output,
    array: parseArrayVisual(raw.array),
    arrays,
    stack: parseStackVisual(raw.stack),
    queue: parseQueueVisual(raw.queue),
    linkedList: parseLinkedListVisual(raw.linkedList ?? raw.list),
    graph: parseGraphVisual(raw.graph)
  };
}
function formatValue(value) {
  if (value === void 0) {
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
function parseWalkthroughBlock(source) {
  const normalized = source.replace(/\r\n/g, "\n");
  const codeMarker = /^---code---\s*$/m;
  const stepsMarker = /^---steps---\s*$/m;
  const codeMatch = codeMarker.exec(normalized);
  if (!codeMatch) {
    return {
      error: "Missing `---code---` section delimiter. Expected `---code---` followed by `---steps---`."
    };
  }
  const afterCodeStart = codeMatch.index + codeMatch[0].length;
  const restAfterCode = normalized.slice(afterCodeStart);
  const stepsMatch = stepsMarker.exec(restAfterCode);
  if (!stepsMatch) {
    return {
      error: "Missing `---steps---` section delimiter after `---code---`."
    };
  }
  const headerRaw = normalized.slice(0, codeMatch.index).trim();
  const codeRaw = restAfterCode.slice(0, stepsMatch.index).replace(/^\n+/, "").replace(/\n+$/, "");
  const stepsRaw = restAfterCode.slice(stepsMatch.index + stepsMatch[0].length).trim();
  if (!codeRaw) {
    return { error: "The `---code---` section is empty." };
  }
  if (!stepsRaw) {
    return { error: "The `---steps---` section is empty." };
  }
  let headerMeta = {};
  if (headerRaw) {
    try {
      const parsedHeader = (0, import_obsidian.parseYaml)(headerRaw);
      if (isRecord(parsedHeader)) {
        headerMeta = parsedHeader;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { error: `Invalid YAML in header metadata: ${msg}` };
    }
  }
  let parsedStepsRaw;
  try {
    parsedStepsRaw = (0, import_obsidian.parseYaml)(stepsRaw);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { error: `Invalid YAML in ---steps---: ${msg}` };
  }
  if (!Array.isArray(parsedStepsRaw) || parsedStepsRaw.length === 0) {
    return { error: "The `---steps---` section must be a non-empty YAML list." };
  }
  const steps = [];
  for (let i = 0; i < parsedStepsRaw.length; i++) {
    const step = parseStep(parsedStepsRaw[i]);
    if (!step) {
      return { error: `Step #${i + 1} is not a valid YAML object.` };
    }
    steps.push(step);
  }
  const title = typeof headerMeta.title === "string" && headerMeta.title.trim() ? headerMeta.title.trim() : "Code Walkthrough";
  const lang = typeof headerMeta.lang === "string" && headerMeta.lang.trim() ? headerMeta.lang.trim() : "code";
  const speedMs = typeof headerMeta.speed === "number" && headerMeta.speed >= 200 ? headerMeta.speed : void 0;
  const spec = {
    title,
    lang,
    speedMs,
    codeLines: codeRaw.split("\n"),
    steps
  };
  return { spec };
}

// src/renderer.ts
var import_obsidian2 = require("obsidian");

// src/highlighter.ts
var KEYWORDS = /* @__PURE__ */ new Set([
  "def",
  "return",
  "while",
  "for",
  "in",
  "if",
  "elif",
  "else",
  "break",
  "continue",
  "pass",
  "and",
  "or",
  "not",
  "is",
  "import",
  "from",
  "as",
  "class",
  "struct",
  "interface",
  "type",
  "func",
  "function",
  "const",
  "let",
  "var",
  "new",
  "export",
  "switch",
  "case",
  "default",
  "try",
  "catch",
  "throw",
  "async",
  "await",
  "public",
  "private",
  "static",
  "void",
  "int",
  "float",
  "double",
  "char",
  "bool",
  "boolean",
  "true",
  "false",
  "null",
  "undefined",
  "None",
  "True",
  "False",
  "self",
  "this",
  // Rust
  "fn",
  "mut",
  "pub",
  "match",
  "loop",
  "use",
  "impl",
  "trait",
  "Some",
  "Ok",
  "Err",
  "usize",
  "i32",
  // C / C++
  "sizeof",
  "unsigned",
  "long",
  "short",
  "typedef",
  "NULL",
  "auto",
  // Go
  "package",
  "defer",
  "go",
  "chan",
  "select",
  "map",
  "make",
  "nil",
  // Java
  "extends",
  "implements",
  "final",
  "protected",
  // SQL
  "SELECT",
  "FROM",
  "WHERE",
  "JOIN",
  "INNER",
  "LEFT",
  "ON",
  "GROUP",
  "BY",
  "HAVING",
  "ORDER",
  "DESC",
  "ASC",
  "LIMIT",
  "AS",
  "AND",
  "OR",
  "COUNT",
  "SUM",
  "AVG",
  "where",
  "from",
  "join",
  "inner",
  "left",
  "on",
  "group",
  "by",
  "having",
  "order",
  "desc",
  "asc",
  "limit",
  // Bash
  "echo",
  "then",
  "fi",
  "do",
  "done",
  "local",
  "exit",
  "set",
  "grep",
  "awk",
  "sed"
]);
var BUILTINS = /* @__PURE__ */ new Set([
  "len",
  "range",
  "print",
  "println!",
  "printf",
  "append",
  "pop",
  "push",
  "shift",
  "unshift",
  "deque",
  "popleft",
  "set",
  "dict",
  "list",
  "str",
  "int",
  "console",
  "Math",
  "Array",
  "Map",
  "Set",
  "fmt",
  "System"
]);
function getCommentPrefix(lang) {
  const normalized = lang.trim().toLowerCase();
  if (normalized === "python" || normalized === "py" || normalized === "bash" || normalized === "sh") {
    return "#";
  }
  if (normalized === "sql" || normalized === "postgres" || normalized === "sqlite") {
    return "--";
  }
  return "//";
}
function appendToken(parent, text, cls) {
  if (!text) {
    return;
  }
  if (!cls) {
    parent.appendChild(document.createTextNode(text));
    return;
  }
  parent.createSpan({ cls, text });
}
function renderHighlightedLine(parent, line, lang) {
  if (line.length === 0) {
    parent.appendChild(document.createTextNode(" "));
    return;
  }
  const commentPrefix = getCommentPrefix(lang);
  let i = 0;
  while (i < line.length) {
    if (commentPrefix === "#" && line[i] === "#" || commentPrefix === "//" && line[i] === "/" && line[i + 1] === "/" || commentPrefix === "--" && line[i] === "-" && line[i + 1] === "-") {
      appendToken(parent, line.slice(i), "cw-tok-comment");
      break;
    }
    const ch = line[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      let end2 = i + 1;
      while (end2 < line.length) {
        if (line[end2] === "\\" && end2 + 1 < line.length) {
          end2 += 2;
          continue;
        }
        if (line[end2] === ch) {
          end2++;
          break;
        }
        end2++;
      }
      appendToken(parent, line.slice(i, end2), "cw-tok-string");
      i = end2;
      continue;
    }
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
      let end2 = i + 1;
      while (end2 < line.length && /[0-9._xXa-fA-F]/.test(line[end2])) {
        end2++;
      }
      appendToken(parent, line.slice(i, end2), "cw-tok-number");
      i = end2;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let end2 = i + 1;
      while (end2 < line.length && /[A-Za-z0-9_]/.test(line[end2])) {
        end2++;
      }
      const word = line.slice(i, end2);
      if (KEYWORDS.has(word)) {
        appendToken(parent, word, "cw-tok-keyword");
      } else if (BUILTINS.has(word) || end2 < line.length && line[end2] === "(") {
        appendToken(parent, word, "cw-tok-func");
      } else {
        appendToken(parent, word, null);
      }
      i = end2;
      continue;
    }
    if (/[=+\-*/%<>!&|^~?:]/.test(ch)) {
      let end2 = i + 1;
      while (end2 < line.length && /[=+\-*/%<>!&|^~?:]/.test(line[end2])) {
        if (commentPrefix === "//" && line[end2 - 1] === "/" && line[end2] === "/" || commentPrefix === "--" && line[end2 - 1] === "-" && line[end2] === "-") {
          end2--;
          break;
        }
        end2++;
      }
      appendToken(parent, line.slice(i, end2), "cw-tok-operator");
      i = end2;
      continue;
    }
    let end = i + 1;
    while (end < line.length && !/[A-Za-z0-9_"'`#/=+\-*/%<>!&|^~?:]/.test(line[end])) {
      end++;
    }
    appendToken(parent, line.slice(i, end), null);
    i = end;
  }
}

// src/visualizers.ts
var SVG_NS = "http://www.w3.org/2000/svg";
function formatCellText(value) {
  if (value === null) {
    return "null";
  }
  return String(value);
}
function createSectionShell(container, title, badgeText, extraCls) {
  const section = container.createDiv({
    cls: extraCls ? `cw-viz-block ${extraCls}` : "cw-viz-block"
  });
  const header = section.createDiv({ cls: "cw-viz-header" });
  header.createSpan({ cls: "cw-viz-title", text: title });
  if (badgeText) {
    header.createSpan({ cls: "cw-viz-action-badge", text: badgeText });
  }
  return section;
}
function buildPointerColorMap(pointers) {
  const colorMap = /* @__PURE__ */ new Map();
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
function groupPointersByIndex(pointers, length) {
  const byIndex = /* @__PURE__ */ new Map();
  const external = [];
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
function renderArrayVisual(container, visual) {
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
        text: `${item.name} \u2192 ${item.index < 0 ? "null (-1)" : String(item.index)}`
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
      ptrSlot.createSpan({ cls: "cw-ptr-arrow", text: "\u2193" });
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
      text: formatCellText(val)
    });
    slot.createDiv({
      cls: "cw-array-index",
      text: String(idx)
    });
  });
}
function renderStackVisual(container, visual) {
  const label = visual.name ? `Stack: ${visual.name}` : "Stack";
  const section = createSectionShell(container, label, visual.action);
  const bucket = section.createDiv({ cls: "cw-stack-bucket" });
  if (visual.items.length === 0) {
    bucket.createDiv({ cls: "cw-empty-label", text: "(empty stack)" });
    return;
  }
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
function renderQueueVisual(container, visual) {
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
        text: formatCellText(item)
      });
      cell.setAttr("aria-label", `Queue position ${idx}`);
    });
  }
  wrapper.createSpan({ cls: "cw-queue-end-tag", text: "BACK" });
}
function renderLinkedListVisual(container, visual) {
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
        text: `${item.name} \u2192 null`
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
    chain.createSpan({ cls: "cw-ll-arrow", text: "\u2190" });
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
      ptrSlot.createSpan({ cls: "cw-ptr-arrow", text: "\u2193" });
    }
    const nodeClasses = ["cw-ll-node"];
    if (foundSet.has(idx)) {
      nodeClasses.push("is-found");
    } else if (highlightSet.has(idx)) {
      nodeClasses.push("is-highlight");
    }
    const nodeBox = col.createDiv({ cls: nodeClasses.join(" ") });
    nodeBox.createSpan({ cls: "cw-ll-val", text: formatCellText(val) });
    nodeBox.createSpan({ cls: "cw-ll-next", text: "\u2022" });
    if (idx < visual.nodes.length - 1) {
      chain.createSpan({
        cls: "cw-ll-arrow",
        text: visual.reversed ? "\u2190" : "\u2192"
      });
    }
  });
  if (!visual.reversed) {
    chain.createSpan({ cls: "cw-ll-arrow", text: "\u2192" });
    chain.createSpan({ cls: "cw-ll-null", text: "null" });
  }
}
function svgEl(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}
function renderGraphEdge(svg, edge, nodeMap, directed, markerSuffix) {
  const fromNode = nodeMap.get(edge.from);
  const toNode = nodeMap.get(edge.to);
  if (!fromNode || !toNode) {
    return;
  }
  const dx = toNode.x - fromNode.x;
  const dy = toNode.y - fromNode.y;
  const dist = Math.hypot(dx, dy) || 1;
  const radius = 21;
  const x1 = fromNode.x + dx / dist * radius;
  const y1 = fromNode.y + dy / dist * radius;
  const x2 = toNode.x - dx / dist * (directed ? radius + 5 : radius);
  const y2 = toNode.y - dy / dist * (directed ? radius + 5 : radius);
  const edgeState = edge.state ?? "default";
  const line = svgEl("line", {
    x1: x1.toFixed(1),
    y1: y1.toFixed(1),
    x2: x2.toFixed(1),
    y2: y2.toFixed(1),
    class: `cw-graph-edge is-${edgeState}`
  });
  if (directed) {
    line.setAttribute("marker-end", `url(#cw-arrow-${edgeState}-${markerSuffix})`);
  }
  svg.appendChild(line);
  if (edge.weight !== void 0) {
    const mx = (fromNode.x + toNode.x) / 2;
    const my = (fromNode.y + toNode.y) / 2;
    const badge = svgEl("rect", {
      x: (mx - 12).toFixed(1),
      y: (my - 9).toFixed(1),
      width: 24,
      height: 18,
      rx: 5,
      class: "cw-graph-weight-bg"
    });
    const label = svgEl("text", {
      x: mx.toFixed(1),
      y: (my + 4).toFixed(1),
      "text-anchor": "middle",
      class: "cw-graph-weight-text"
    });
    label.textContent = String(edge.weight);
    svg.appendChild(badge);
    svg.appendChild(label);
  }
}
var graphIdCounter = 0;
function renderGraphVisual(container, visual) {
  const label = visual.name ? `Graph: ${visual.name}` : "Graph";
  const section = createSectionShell(container, label);
  const markerSuffix = String(++graphIdCounter);
  const directed = Boolean(visual.directed);
  const svgWrap = section.createDiv({ cls: "cw-graph-wrap" });
  const svg = svgEl("svg", {
    viewBox: "0 0 420 220",
    class: "cw-graph-svg",
    role: "img",
    "aria-label": label
  });
  if (directed) {
    const defs = svgEl("defs", {});
    const states = ["default", "active", "visited", "path"];
    for (const state of states) {
      const marker = svgEl("marker", {
        id: `cw-arrow-${state}-${markerSuffix}`,
        viewBox: "0 0 10 10",
        refX: 8,
        refY: 5,
        markerWidth: 6,
        markerHeight: 6,
        orient: "auto-start-reverse"
      });
      const path = svgEl("path", {
        d: "M 0 1.5 L 9 5 L 0 8.5 z",
        class: `cw-graph-arrowhead is-${state}`
      });
      marker.appendChild(path);
      defs.appendChild(marker);
    }
    svg.appendChild(defs);
  }
  const nodeMap = /* @__PURE__ */ new Map();
  for (const node of visual.nodes) {
    nodeMap.set(node.id, node);
  }
  for (const edge of visual.edges) {
    renderGraphEdge(svg, edge, nodeMap, directed, markerSuffix);
  }
  for (const node of visual.nodes) {
    const group = svgEl("g", {
      class: `cw-graph-node is-${node.state ?? "default"}`
    });
    const circle = svgEl("circle", {
      cx: node.x,
      cy: node.y,
      r: 20,
      class: "cw-graph-circle"
    });
    const text = svgEl("text", {
      x: node.x,
      y: node.y + 4.5,
      "text-anchor": "middle",
      class: "cw-graph-label"
    });
    text.textContent = node.label ?? node.id;
    group.appendChild(circle);
    group.appendChild(text);
    svg.appendChild(group);
  }
  svgWrap.appendChild(svg);
  const legend = section.createDiv({ cls: "cw-graph-legend" });
  const items = [
    { cls: "is-current", text: "Current" },
    { cls: "is-queued", text: "Queued" },
    { cls: "is-visited", text: "Visited" },
    { cls: "is-path", text: "Path" }
  ];
  for (const item of items) {
    const chip = legend.createSpan({ cls: "cw-legend-item" });
    chip.createSpan({ cls: `cw-legend-dot ${item.cls}` });
    chip.createSpan({ text: item.text });
  }
}
function renderStepVisuals(container, step) {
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

// src/renderer.ts
var SPEED_MULTIPLIERS = [1, 1.5, 2, 0.5];
function renderErrorCard(container, message) {
  container.empty();
  const card = container.createDiv({ cls: "cw-error-card" });
  card.createDiv({ cls: "cw-error-title", text: "Code Walkthrough syntax error" });
  card.createDiv({ cls: "cw-error-message", text: message });
}
var WalkthroughRenderChild = class extends import_obsidian2.MarkdownRenderChild {
  spec;
  getSettings;
  currentIndex = 0;
  isPlaying = false;
  speedIdx = 0;
  timerId = null;
  rootEl;
  stepCounterEl;
  speedBtnEl;
  playBtnEl;
  prevBtnEl;
  nextBtnEl;
  resetBtnEl;
  endBtnEl;
  codeRows = [];
  rightPaneEl;
  noteBannerEl;
  progressDots = [];
  progressFillEl;
  constructor(containerEl, spec, getSettings) {
    super(containerEl);
    this.spec = spec;
    this.getSettings = getSettings;
  }
  onload() {
    this.buildShell();
    this.renderStep();
  }
  onunload() {
    this.stopPlayback();
  }
  buildShell() {
    this.containerEl.empty();
    const settings = this.getSettings();
    this.rootEl = this.containerEl.createDiv({
      cls: settings.compactMode ? "cw-card is-compact" : "cw-card"
    });
    this.rootEl.setAttr("tabindex", "0");
    this.rootEl.setAttr("aria-label", `Code walkthrough: ${this.spec.title}`);
    this.registerDomEvent(this.rootEl, "keydown", (ev) => {
      if (ev.key === "ArrowRight") {
        ev.preventDefault();
        this.stopPlayback();
        this.stepNext();
      } else if (ev.key === "ArrowLeft") {
        ev.preventDefault();
        this.stopPlayback();
        this.stepPrev();
      } else if (ev.key === " ") {
        ev.preventDefault();
        this.togglePlay();
      } else if (ev.key === "Home") {
        ev.preventDefault();
        this.stopPlayback();
        this.goToStep(0);
      } else if (ev.key === "End") {
        ev.preventDefault();
        this.stopPlayback();
        this.goToStep(this.spec.steps.length - 1);
      }
    });
    const header = this.rootEl.createDiv({ cls: "cw-header" });
    const titleGroup = header.createDiv({ cls: "cw-title-group" });
    titleGroup.createSpan({ cls: "cw-status-dot" });
    titleGroup.createSpan({ cls: "cw-title-text", text: this.spec.title });
    titleGroup.createSpan({ cls: "cw-lang-pill", text: this.spec.lang });
    const headerMeta = header.createDiv({ cls: "cw-header-meta" });
    this.stepCounterEl = headerMeta.createSpan({ cls: "cw-step-counter" });
    this.speedBtnEl = headerMeta.createEl("button", {
      cls: "cw-speed-btn",
      text: "1x",
      type: "button"
    });
    this.speedBtnEl.setAttr("aria-label", "Cycle playback speed");
    this.registerDomEvent(this.speedBtnEl, "click", () => {
      this.speedIdx = (this.speedIdx + 1) % SPEED_MULTIPLIERS.length;
      const mult = SPEED_MULTIPLIERS[this.speedIdx];
      this.speedBtnEl.setText(`${mult}x`);
      if (this.isPlaying) {
        this.startPlayback();
      }
    });
    const body = this.rootEl.createDiv({ cls: "cw-body" });
    const codePane = body.createDiv({ cls: "cw-code-pane" });
    const codePre = codePane.createDiv({ cls: "cw-code-lines" });
    this.codeRows = this.spec.codeLines.map((lineText, idx) => {
      const lineNum = idx + 1;
      const row = codePre.createDiv({ cls: "cw-code-line" });
      if (settings.showLineNumbers) {
        row.createSpan({ cls: "cw-line-num", text: String(lineNum) });
      }
      row.createSpan({ cls: "cw-line-marker", text: "\u25B6" });
      const contentEl = row.createSpan({ cls: "cw-line-content" });
      renderHighlightedLine(contentEl, lineText, this.spec.lang);
      this.registerDomEvent(row, "click", () => {
        const matchIdx = this.spec.steps.findIndex((s) => s.lines.includes(lineNum));
        if (matchIdx !== -1) {
          this.stopPlayback();
          this.goToStep(matchIdx);
        }
      });
      return row;
    });
    this.rightPaneEl = body.createDiv({ cls: "cw-state-pane" });
    this.noteBannerEl = this.rootEl.createDiv({ cls: "cw-note-banner" });
    const footer = this.rootEl.createDiv({ cls: "cw-footer" });
    const controls = footer.createDiv({ cls: "cw-controls" });
    this.resetBtnEl = this.makeControlBtn(controls, "\u23EE", "First step (Home)", () => {
      this.stopPlayback();
      this.goToStep(0);
    });
    this.prevBtnEl = this.makeControlBtn(controls, "\u25C0 Prev", "Previous step (\u2190)", () => {
      this.stopPlayback();
      this.stepPrev();
    });
    this.playBtnEl = this.makeControlBtn(controls, "\u25B6 Play", "Play / Pause (Space)", () => {
      this.togglePlay();
    });
    this.playBtnEl.addClass("is-primary");
    this.nextBtnEl = this.makeControlBtn(controls, "Next \u25B6", "Next step (\u2192)", () => {
      this.stopPlayback();
      this.stepNext();
    });
    this.endBtnEl = this.makeControlBtn(controls, "\u23ED", "Last step (End)", () => {
      this.stopPlayback();
      this.goToStep(this.spec.steps.length - 1);
    });
    footer.createSpan({ cls: "cw-kbd-hint", text: "\u2190 \u2192 Space" });
    const timeline = footer.createDiv({ cls: "cw-timeline" });
    const track = timeline.createDiv({ cls: "cw-progress-track" });
    this.progressFillEl = track.createDiv({ cls: "cw-progress-fill" });
    const dotsRow = timeline.createDiv({ cls: "cw-dots-row" });
    this.progressDots = this.spec.steps.map((_, idx) => {
      const dot = dotsRow.createEl("button", {
        cls: "cw-step-dot",
        type: "button"
      });
      dot.setAttr("aria-label", `Jump to step ${idx + 1}`);
      this.registerDomEvent(dot, "click", () => {
        this.stopPlayback();
        this.goToStep(idx);
      });
      return dot;
    });
  }
  makeControlBtn(parent, label, ariaLabel, onClick) {
    const btn = parent.createEl("button", {
      cls: "cw-ctrl-btn",
      text: label,
      type: "button"
    });
    btn.setAttr("aria-label", ariaLabel);
    this.registerDomEvent(btn, "click", onClick);
    return btn;
  }
  goToStep(index) {
    const clamped = Math.max(0, Math.min(this.spec.steps.length - 1, index));
    this.currentIndex = clamped;
    this.renderStep();
  }
  stepNext() {
    if (this.currentIndex < this.spec.steps.length - 1) {
      this.goToStep(this.currentIndex + 1);
    } else if (this.getSettings().autoLoop && this.isPlaying) {
      this.goToStep(0);
    } else {
      this.stopPlayback();
    }
  }
  stepPrev() {
    if (this.currentIndex > 0) {
      this.goToStep(this.currentIndex - 1);
    }
  }
  togglePlay() {
    if (this.isPlaying) {
      this.stopPlayback();
      return;
    }
    if (this.currentIndex >= this.spec.steps.length - 1) {
      this.currentIndex = 0;
      this.renderStep();
    }
    this.startPlayback();
  }
  startPlayback() {
    this.clearTimer();
    this.isPlaying = true;
    this.rootEl.addClass("is-playing");
    this.playBtnEl.setText("\u23F8 Pause");
    this.playBtnEl.addClass("is-playing");
    const baseMs = this.spec.speedMs ?? this.getSettings().defaultSpeedMs;
    const mult = SPEED_MULTIPLIERS[this.speedIdx];
    const intervalMs = Math.max(200, Math.round(baseMs / mult));
    this.timerId = window.setInterval(() => {
      if (this.currentIndex >= this.spec.steps.length - 1) {
        if (this.getSettings().autoLoop) {
          this.goToStep(0);
        } else {
          this.stopPlayback();
        }
      } else {
        this.goToStep(this.currentIndex + 1);
      }
    }, intervalMs);
  }
  stopPlayback() {
    this.clearTimer();
    this.rootEl.removeClass("is-playing");
    if (this.isPlaying) {
      this.isPlaying = false;
      this.playBtnEl.setText("\u25B6 Play");
      this.playBtnEl.removeClass("is-playing");
    }
  }
  clearTimer() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }
  renderStep() {
    const step = this.spec.steps[this.currentIndex];
    const prevStep = this.currentIndex > 0 ? this.spec.steps[this.currentIndex - 1] : void 0;
    const total = this.spec.steps.length;
    this.stepCounterEl.setText(`Step ${this.currentIndex + 1} / ${total}`);
    this.resetBtnEl.disabled = this.currentIndex === 0;
    this.prevBtnEl.disabled = this.currentIndex === 0;
    this.nextBtnEl.disabled = this.currentIndex === total - 1;
    this.endBtnEl.disabled = this.currentIndex === total - 1;
    const activeSet = new Set(step.lines);
    this.codeRows.forEach((row, idx) => {
      if (activeSet.has(idx + 1)) {
        row.addClass("is-active");
      } else {
        row.removeClass("is-active");
      }
    });
    this.rightPaneEl.empty();
    const hasVisuals = renderStepVisuals(this.rightPaneEl, step);
    const hasVars = Boolean(step.vars && Object.keys(step.vars).length > 0);
    const hasOutput = Boolean(step.output && step.output.length > 0);
    if (hasVars && step.vars) {
      this.renderVariablesSection(this.rightPaneEl, step.vars, prevStep?.vars);
    }
    if (hasOutput && step.output) {
      this.renderOutputSection(this.rightPaneEl, step.output);
    }
    if (!hasVisuals && !hasVars && !hasOutput) {
      this.rightPaneEl.createDiv({
        cls: "cw-empty-state",
        text: "No variables or structures modified on this step."
      });
    }
    this.noteBannerEl.empty();
    if (step.badge) {
      this.noteBannerEl.createSpan({ cls: "cw-step-badge", text: step.badge });
    }
    this.noteBannerEl.createSpan({
      cls: "cw-step-note",
      text: step.note ?? "Follow the highlighted line and state changes."
    });
    const pct = total > 1 ? this.currentIndex / (total - 1) * 100 : 100;
    this.progressFillEl.setCssProps({ width: `${pct.toFixed(1)}%` });
    this.progressDots.forEach((dot, idx) => {
      dot.removeClass("is-current");
      dot.removeClass("is-done");
      if (idx === this.currentIndex) {
        dot.addClass("is-current");
      } else if (idx < this.currentIndex) {
        dot.addClass("is-done");
      }
    });
  }
  renderVariablesSection(container, vars, prevVars) {
    const block = container.createDiv({ cls: "cw-viz-block cw-vars-block" });
    const header = block.createDiv({ cls: "cw-viz-header" });
    header.createSpan({ cls: "cw-viz-title", text: "Variables" });
    const grid = block.createDiv({ cls: "cw-vars-grid" });
    for (const [key, rawVal] of Object.entries(vars)) {
      const currText = formatValue(rawVal);
      const hadPrev = prevVars !== void 0 && Object.prototype.hasOwnProperty.call(prevVars, key);
      const prevText = hadPrev ? formatValue(prevVars[key]) : void 0;
      const isNew = prevVars !== void 0 && !hadPrev;
      const isModified = prevText !== void 0 && prevText !== currText;
      const rowCls = isNew || isModified ? "cw-var-chip is-changed" : "cw-var-chip";
      const chip = grid.createDiv({ cls: rowCls });
      chip.createSpan({ cls: "cw-var-name", text: key });
      const valGroup = chip.createDiv({ cls: "cw-var-val-group" });
      if (isModified && prevText !== void 0) {
        valGroup.createSpan({ cls: "cw-var-prev-val", text: prevText });
        valGroup.createSpan({ cls: "cw-var-arrow", text: "\u2192" });
      } else if (isNew) {
        valGroup.createSpan({ cls: "cw-var-new-tag", text: "new" });
      }
      valGroup.createSpan({ cls: "cw-var-val", text: currText });
    }
  }
  renderOutputSection(container, lines) {
    const block = container.createDiv({ cls: "cw-viz-block cw-output-block" });
    const header = block.createDiv({ cls: "cw-viz-header" });
    header.createSpan({ cls: "cw-viz-title", text: "Console Output" });
    const outBox = block.createDiv({ cls: "cw-output-lines" });
    for (const line of lines) {
      const row = outBox.createDiv({ cls: "cw-output-line" });
      row.createSpan({ cls: "cw-output-prompt", text: ">" });
      row.createSpan({ cls: "cw-output-text", text: line });
    }
  }
};

// src/settings.ts
var import_obsidian3 = require("obsidian");
var DEFAULT_SETTINGS = {
  defaultSpeedMs: 1200,
  autoLoop: false,
  showLineNumbers: true,
  compactMode: false
};
var CodeWalkthroughSettingTab = class extends import_obsidian3.PluginSettingTab {
  plugin;
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    new import_obsidian3.Setting(containerEl).setName("Playback speed (ms per step)").setDesc("Default interval between steps during play mode (unless overridden in the block header).").addSlider((slider) => {
      slider.setLimits(400, 3e3, 100).setValue(this.plugin.settings.defaultSpeedMs).setDynamicTooltip();
      slider.sliderEl.addEventListener("input", () => {
        this.plugin.settings.defaultSpeedMs = slider.getValue();
        void this.plugin.saveSettings();
      });
    });
    new import_obsidian3.Setting(containerEl).setName("Loop playback automatically").setDesc("Restart from step 1 after reaching the end during automatic playback.").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.autoLoop).onChange(async (value) => {
        this.plugin.settings.autoLoop = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian3.Setting(containerEl).setName("Show code line numbers").setDesc("Display line numbers in the walkthrough code gutter.").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.showLineNumbers).onChange(async (value) => {
        this.plugin.settings.showLineNumbers = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian3.Setting(containerEl).setName("Compact mode").setDesc("Use tighter spacing inside walkthrough cards (useful for split panes or narrow columns).").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.compactMode).onChange(async (value) => {
        this.plugin.settings.compactMode = value;
        await this.plugin.saveSettings();
      });
    });
  }
};

// src/templates.ts
var BINARY_SEARCH_TEMPLATE = `\`\`\`walkthrough
lang: python
title: Binary Search
---code---
def binary_search(arr, target):
    l, r = 0, len(arr) - 1
    while l <= r:
        mid = (l + r) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            l = mid + 1
        else:
            r = mid - 1
    return -1
---steps---
- line: 2
  badge: Init
  vars: { l: 0, r: 5, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 0, r: 5 }
  note: Initialize left and right boundaries across the sorted array.
- line: 4
  badge: Midpoint
  vars: { l: 0, r: 5, mid: 2, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 0, mid: 2, r: 5 }
    highlight: [2]
  note: Compute mid = (0 + 5) // 2 = 2. Inspect arr[2] = 14.
- line: 8
  badge: Narrow Right
  vars: { l: 3, r: 5, mid: 2, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 3, r: 5 }
    dimmed: [0, 1, 2]
  note: Since 14 < 23, discard the left half and set l = mid + 1 = 3.
- line: 4
  badge: Midpoint
  vars: { l: 3, r: 5, mid: 4, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 3, mid: 4, r: 5 }
    highlight: [4]
    dimmed: [0, 1, 2]
  note: Compute mid = (3 + 5) // 2 = 4. Inspect arr[4] = 31.
- line: 10
  badge: Narrow Left
  vars: { l: 3, r: 3, mid: 4, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 3, r: 3 }
    dimmed: [0, 1, 2, 4, 5]
  note: Since 31 > 23, discard the right half and set r = mid - 1 = 3.
- line: 6
  badge: Found!
  vars: { l: 3, r: 3, mid: 3, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { mid: 3 }
    found: [3]
    dimmed: [0, 1, 2, 4, 5]
  output: "Found target 23 at index 3"
  note: arr[3] == 23! Return index 3.
\`\`\`
`;
var BFS_GRAPH_TEMPLATE = `\`\`\`walkthrough
lang: python
title: Breadth-First Search (BFS)
---code---
def bfs(graph, start):
    queue = deque([start])
    visited = {start}
    while queue:
        node = queue.popleft()
        for nbr in graph[node]:
            if nbr not in visited:
                visited.add(nbr)
                queue.append(nbr)
---steps---
- line: 3
  badge: Init
  vars: { start: A, visited: ["A"] }
  queue:
    name: queue
    items: ["A"]
    action: enqueue A
  graph:
    name: graph
    nodes:
      - { id: A, x: 70, y: 110, state: queued }
      - { id: B, x: 185, y: 50, state: default }
      - { id: C, x: 185, y: 170, state: default }
      - { id: D, x: 325, y: 110, state: default }
    edges:
      - { from: A, to: B }
      - { from: A, to: C }
      - { from: B, to: D }
      - { from: C, to: D }
  note: Start BFS at node A, mark it visited, and push it into the queue.
- line: 5
  badge: Dequeue A
  vars: { node: A, visited: ["A"] }
  queue:
    name: queue
    items: []
    action: popleft \u2192 A
  graph:
    name: graph
    nodes:
      - { id: A, x: 70, y: 110, state: current }
      - { id: B, x: 185, y: 50, state: default }
      - { id: C, x: 185, y: 170, state: default }
      - { id: D, x: 325, y: 110, state: default }
    edges:
      - { from: A, to: B, state: active }
      - { from: A, to: C, state: active }
      - { from: B, to: D }
      - { from: C, to: D }
  output: ["Visited A"]
  note: Pop A from the front of the queue and inspect its neighbors B and C.
- line: 9
  badge: Enqueue B, C
  vars: { node: A, visited: ["A", "B", "C"] }
  queue:
    name: queue
    items: ["B", "C"]
    action: enqueue B, C
  graph:
    name: graph
    nodes:
      - { id: A, x: 70, y: 110, state: visited }
      - { id: B, x: 185, y: 50, state: queued }
      - { id: C, x: 185, y: 170, state: queued }
      - { id: D, x: 325, y: 110, state: default }
    edges:
      - { from: A, to: B, state: visited }
      - { from: A, to: C, state: visited }
      - { from: B, to: D }
      - { from: C, to: D }
  output: ["Visited A"]
  note: Both B and C are unvisited, so mark them visited and enqueue them.
- line: 5
  badge: Visit B \u2192 D
  vars: { node: B, visited: ["A", "B", "C", "D"] }
  queue:
    name: queue
    items: ["C", "D"]
    action: pop B, push D
  graph:
    name: graph
    nodes:
      - { id: A, x: 70, y: 110, state: visited }
      - { id: B, x: 185, y: 50, state: current }
      - { id: C, x: 185, y: 170, state: queued }
      - { id: D, x: 325, y: 110, state: queued }
    edges:
      - { from: A, to: B, state: visited }
      - { from: A, to: C, state: visited }
      - { from: B, to: D, state: active }
      - { from: C, to: D }
  output: ["Visited A", "Visited B"]
  note: Dequeue B and discover node D.
- line: 4
  badge: Done
  vars: { node: D, visited: ["A", "B", "C", "D"] }
  queue:
    name: queue
    items: []
    action: queue empty
  graph:
    name: graph
    nodes:
      - { id: A, x: 70, y: 110, state: path }
      - { id: B, x: 185, y: 50, state: path }
      - { id: C, x: 185, y: 170, state: visited }
      - { id: D, x: 325, y: 110, state: path }
    edges:
      - { from: A, to: B, state: path }
      - { from: A, to: C, state: visited }
      - { from: B, to: D, state: path }
      - { from: C, to: D, state: visited }
  output: ["Visited A", "Visited B", "Visited C", "Visited D"]
  note: Queue is empty \u2014 shortest-hop traversal complete!
\`\`\`
`;
var REVERSE_LINKED_LIST_TEMPLATE = `\`\`\`walkthrough
lang: typescript
title: Reverse Linked List
---code---
function reverseList(head: ListNode | null) {
  let prev = null;
  let curr = head;
  while (curr !== null) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}
---steps---
- line: 3
  badge: Init
  vars: { prev: null, curr: 10 }
  linkedList:
    name: list
    nodes: [10, 20, 30]
    pointers: { prev: -1, curr: 0 }
    highlight: [0]
  note: Start with prev = null and curr pointing to the head node (10).
- line: 5
  badge: Save Next
  vars: { prev: null, curr: 10, next: 20 }
  linkedList:
    name: list
    nodes: [10, 20, 30]
    pointers: { prev: -1, curr: 0, next: 1 }
    highlight: [0, 1]
  note: Save curr.next (20) before reversing the link.
- line: 7
  badge: Advance
  vars: { prev: 10, curr: 20 }
  linkedList:
    name: list
    nodes: [10, 20, 30]
    pointers: { prev: 0, curr: 1 }
    found: [0]
    highlight: [1]
  note: Node 10 now points backward; move prev and curr forward.
- line: 10
  badge: Reversed
  vars: { prev: 30, curr: null }
  linkedList:
    name: list
    nodes: [10, 20, 30]
    pointers: { prev: 2, curr: 3 }
    found: [0, 1, 2]
    reversed: true
  note: Loop terminates when curr becomes null; return prev (30) as new head.
\`\`\`
`;
var BALANCED_PARENS_STACK_TEMPLATE = `\`\`\`walkthrough
lang: python
title: Valid Parentheses (Stack)
---code---
def is_valid(s):
    stack = []
    pairs = {")": "(", "]": "[", "}": "{"}
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        elif not stack or stack.pop() != pairs[ch]:
            return False
    return len(stack) == 0
---steps---
- line: 6
  badge: Push '('
  vars: { ch: "(", idx: 0 }
  array:
    name: input
    values: ["(", "[", "]", ")"]
    pointers: { ch: 0 }
    highlight: [0]
  stack:
    name: stack
    items: ["("]
    action: push "("
  note: Opening bracket '(' is pushed onto the stack.
- line: 6
  badge: Push '['
  vars: { ch: "[", idx: 1 }
  array:
    name: input
    values: ["(", "[", "]", ")"]
    pointers: { ch: 1 }
    highlight: [1]
    dimmed: [0]
  stack:
    name: stack
    items: ["(", "["]
    action: push "["
  note: Opening bracket '[' is pushed on top of '('.
- line: 7
  badge: Match ']'
  vars: { ch: "]", idx: 2, popped: "[" }
  array:
    name: input
    values: ["(", "[", "]", ")"]
    pointers: { ch: 2 }
    found: [1, 2]
    dimmed: [0]
  stack:
    name: stack
    items: ["("]
    action: pop "[" == pairs["]"]
  note: Closing ']' matches top of stack '[' \u2014 pop it.
- line: 9
  badge: Valid!
  vars: { ch: ")", idx: 3, popped: "(" }
  array:
    name: input
    values: ["(", "[", "]", ")"]
    found: [0, 1, 2, 3]
  stack:
    name: stack
    items: []
    action: stack empty \u2192 True
  output: ["Balanced expression: True"]
  note: All brackets matched and the stack is empty \u2014 return True!
\`\`\`
`;

// src/main.ts
var CodeWalkthroughPlugin = class extends import_obsidian4.Plugin {
  settings = { ...DEFAULT_SETTINGS };
  async onload() {
    await this.loadSettings();
    this.registerMarkdownCodeBlockProcessor("walkthrough", (source, el, ctx) => {
      const result = parseWalkthroughBlock(source);
      if (result.error || !result.spec) {
        renderErrorCard(el, result.error ?? "Unable to parse walkthrough block.");
        return;
      }
      const child = new WalkthroughRenderChild(el, result.spec, () => this.settings);
      ctx.addChild(child);
    });
    this.addCommand({
      id: "copy-ai-walkthrough-prompt",
      name: "Copy AI prompt to explain selected code as a walkthrough",
      editorCallback: (editor) => {
        const selected = editor.getSelection().trim();
        const prompt = buildAiWalkthroughPrompt(selected);
        void navigator.clipboard.writeText(prompt).then(() => {
          new import_obsidian4.Notice(
            selected ? "Copied AI walkthrough prompt with your selected code!" : "Copied blank AI walkthrough prompt \u2014 paste your code and send to any AI."
          );
        }).catch(() => {
          new import_obsidian4.Notice("Unable to access clipboard. Check OS/Obsidian clipboard permissions.");
        });
      }
    });
    this.addCommand({
      id: "insert-walkthrough-binary-search",
      name: "Insert walkthrough template: binary search (array)",
      editorCallback: (editor) => {
        editor.replaceSelection(BINARY_SEARCH_TEMPLATE);
      }
    });
    this.addCommand({
      id: "insert-walkthrough-bfs-graph",
      name: "Insert walkthrough template: BFS (graph and queue)",
      editorCallback: (editor) => {
        editor.replaceSelection(BFS_GRAPH_TEMPLATE);
      }
    });
    this.addCommand({
      id: "insert-walkthrough-linked-list",
      name: "Insert walkthrough template: reverse linked list",
      editorCallback: (editor) => {
        editor.replaceSelection(REVERSE_LINKED_LIST_TEMPLATE);
      }
    });
    this.addCommand({
      id: "insert-walkthrough-stack",
      name: "Insert walkthrough template: valid parentheses (stack)",
      editorCallback: (editor) => {
        editor.replaceSelection(BALANCED_PARENS_STACK_TEMPLATE);
      }
    });
    this.addSettingTab(new CodeWalkthroughSettingTab(this.app, this));
  }
  async loadSettings() {
    const loaded = await this.loadData();
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...loaded ?? {}
    };
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
};

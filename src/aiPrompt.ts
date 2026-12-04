// src/aiPrompt.ts

/**
 * Builds a self-contained prompt that instructs any AI assistant to convert
 * a code snippet into an interactive ```walkthrough Markdown block.
 */
export function buildAiWalkthroughPrompt(selectedCode?: string): string {
  const codeBlock =
    selectedCode && selectedCode.trim().length > 0
      ? selectedCode.trim()
      : "[PASTE YOUR CODE HERE]";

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
    "- line: <1-based line number, range like \"4-6\", or use lines: [2, 5]>",
    "  badge: <1-3 word phase tag>",
    "  vars: { key: value }",
    "  note: <concise 1-2 sentence explanation of why this step matters>",
    "```",
    "2. Ensure `---steps---` is valid YAML:",
    "   - Always wrap strings containing `: `, `[`, `]`, `{`, `}`, `#`, arrows, or quotes in double quotes (e.g. `note: \"x: 10\"`).",
    "3. Add `output: [\"line\"]` only on steps that print or return a visible result.",
    "4. Add ONLY the visualizers that genuinely clarify the algorithm:",
    "   - `array: { name: arr, values: [...], pointers: { l: 0 }, highlight: [1], found: [2], swapped: [0, 1], dimmed: [3] }`",
    "   - `stack: { name: s, items: [...], action: \"push x\" }`",
    "   - `queue: { name: q, items: [...], action: \"enqueue x\" }`",
    "   - `linkedList: { name: list, nodes: [...], pointers: { prev: -1, curr: 0 }, highlight: [0], found: [1], reversed: false }`",
    "   - `graph: { name: g, directed: true, nodes: [{ id: A, x: 60, y: 110, state: current }], edges: [{ from: A, to: B, weight: 2, state: active }] }`",
    "     (Valid node states: default, current, visited, queued, path. Keep x in 35..385 and y in 30..190.)",
    "5. Output ONLY the ```walkthrough block so I can paste it directly into Obsidian.",
    "",
    "Code to explain:",
    "```",
    codeBlock,
    "```",
  ].join("\n");
}

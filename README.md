# Code Walkthrough for AI

Turn static code snippets into **interactive step-by-step walkthroughs** inside Obsidian — complete with active line highlighting, live variable diffs, console output, and built-in data structure visualizers (`Array`, `Stack`, `Queue`, `Linked List`, and SVG `Graph`).

Designed so **both humans and AI assistants** can explain code clearly inside plain, 100% offline Markdown notes.

> **Author:** [TheoCerveraLede](https://github.com/TheoCerveraLede) · **GitHub Repository:** [obsidian-code-walkthrough](https://github.com/TheoCerveraLede/obsidian-code-walkthrough)

---

## Showcase

### Simple Sequential Code — Line-by-Line Explanation (Python)
You don't need complex data structures to benefit from Code Walkthrough — explain everyday functions and sequential scripts line by line with live variables and console output.

![Simple Sequential Python Line-by-Line Walkthrough](https://raw.githubusercontent.com/TheoCerveraLede/obsidian-code-walkthrough/main/docs/media/python-sequential.gif)

### Binary Search — Array, Color-Coded Pointers & Live Variable Diffs
Step through sorted search ranges with stacked `l / mid / r` pointers, dimmed eliminated halves, and `old → new` variable change badges.

![Binary Search Interactive Walkthrough](https://raw.githubusercontent.com/TheoCerveraLede/obsidian-code-walkthrough/main/docs/media/binary-search.gif)

### Dijkstra Shortest Path — Directed Weighted Graph + Priority Queue (Go)
Combine an SVG directed graph (`current`, `queued`, `visited`, `path` states & edge weights) with a live Min-Heap Queue and console output.

![Dijkstra Shortest Path in Go](https://raw.githubusercontent.com/TheoCerveraLede/obsidian-code-walkthrough/main/docs/media/dijkstra-graph.gif)

### Valid Parentheses — Synced Input Array + LIFO Stack
Track character-by-character input scanning alongside live `push` / `pop` stack transitions.

![Valid Parentheses Stack Walkthrough](https://raw.githubusercontent.com/TheoCerveraLede/obsidian-code-walkthrough/main/docs/media/stack-parens.gif)

### SQL Logical Execution Order — Light & Dark Theme Ready
Adapts automatically to Obsidian's Dark and Light themes (`FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY`).

![SQL Query Execution Order in Light Mode](https://raw.githubusercontent.com/TheoCerveraLede/obsidian-code-walkthrough/main/docs/media/sql-execution-light.png)

---

## Why Code Walkthrough?

When you study algorithms, read unfamiliar backend code, or ask an AI assistant to explain a tricky function, traditional notes fall short:

- **Static code blocks** force you to trace loops, pointers, and state changes in your head.
- **Excalidraw / Mermaid** diagrams are static — they require drawing separate frames per iteration and have no Play/Pause or code synchronization.
- **Code execution plugins** only print final `stdout`, hiding *how* variables evolved along the way.

**Code Walkthrough** bridges the gap: write (or generate with AI) a single ```` ```walkthrough ```` fenced block in your note, and Obsidian renders an interactive player right inside your document.

---

## Key Features

- **Language-agnostic**: Works with Python, TypeScript/JavaScript, C/C++, Rust, Go, Java, SQL, Bash, or pseudocode — no compilers or external runtimes required.
- **Live Variable Diffs**: Automatically highlights newly created variables (`new`) and values that changed since the previous step (`prev → next`).
- **5 Built-In Data Structure Visualizers**:
  - **Array**: Indexed cells, stacked pointer badges (`l`, `mid`, `r`), and state colors (`highlight`, `found`, `swapped`, `dimmed`).
  - **Stack (LIFO)**: Vertical stack container with `TOP` badge and action labels.
  - **Queue (FIFO)**: Horizontal `FRONT` → `BACK` track with action labels.
  - **Linked List**: `[val | •]` node chain with pointer labels (`prev`, `curr`, `next`, `head`) and `null` handling.
  - **Graph (SVG)**: Directed or undirected graphs with edge weights and color states (`current`, `queued`, `visited`, `path`).
- **Smooth Controls & Keyboard Navigation**:
  - `⏮` Reset, `◀ Prev`, `▶ Play / ⏸ Pause`, `Next ▶`, `⏭` End
  - Speed toggle (`0.5x`, `1x`, `1.5x`, `2x`)
  - Clickable timeline dots and clickable code lines (jump straight to the step visiting that line)
  - Focus card shortcuts: `→` / `←` (Next/Prev), `Space` (Play/Pause), `Home` / `End`
- **Built-In AI Prompt Copier**: Select any code block in Obsidian and run **`Copy AI prompt to explain selected code as a walkthrough`** from the Command Palette.

---

## How to Use

Create a fenced code block with the language tag `walkthrough` containing three sections: **header metadata**, `---code---`, and `---steps---`.

````markdown
```walkthrough
lang: python
title: Binary Search
---code---
def binary_search(arr, target):
    l, r = 0, len(arr) - 1
    while l <= r:
        mid = (l + r) // 2
        if arr[mid] == target:
            return mid
---steps---
- line: 2
  badge: Init
  vars: { l: 0, r: 5, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 0, r: 5 }
  note: "Set left and right pointers at the ends of the array."
- line: 4
  badge: Midpoint
  vars: { l: 0, r: 5, mid: 2, target: 23 }
  array:
    name: arr
    values: [2, 8, 14, 23, 31, 42]
    pointers: { l: 0, mid: 2, r: 5 }
    highlight: [2]
  note: "Compute mid = 2. Inspect arr[2] = 14."
```
````

### Header Fields

| Field | Required | Description |
| :--- | :---: | :--- |
| `lang` | No | Language ID for syntax highlighting (`python`, `typescript`, `c`, `rust`, `go`, `java`, `sql`, `bash`, etc.). |
| `title` | No | Card title shown in the player header. |
| `speed` | No | Playback interval in milliseconds (minimum `200`). Defaults to plugin settings. |

### Step Fields (`---steps---` YAML list)

| Field | Description |
| :--- | :--- |
| `line` / `lines` | 1-based line number (`4`), range (`"4-6"`), comma list (`"1,6"`), or YAML array (`[2, 5]`). |
| `badge` | Short phase tag shown beside the explanation note. |
| `vars` | Key-value map displayed in the **Variables** panel with automatic diff detection. |
| `output` | Single string or string list shown in the **Console Output** panel. |
| `note` | Concise 1–2 sentence explanation for the current step. |
| `array` / `arrays` | One or multiple indexed arrays (`values`, `pointers`, `highlight`, `found`, `swapped`, `dimmed`). |
| `stack` | LIFO stack (`name`, `items`, `action`, `highlightTop`). |
| `queue` | FIFO queue (`name`, `items`, `action`). |
| `linkedList` | Linked list (`name`, `nodes`, `pointers`, `highlight`, `found`, `reversed`). |
| `graph` | SVG graph (`name`, `directed`, `nodes: [{id, x, y, state}]`, `edges: [{from, to, weight, state}]`). |

> **Tip (YAML safety):** Wrap `note`, `badge`, or `output` strings in double quotes whenever they contain `: `, brackets (`[` / `]`), braces, `#`, or quotes.

---

## Supercharge Your Notes with AI Assistants

One of the best ways to use **Code Walkthrough** is as a **universal interactive output format for any LLM** (ChatGPT, Claude, Gemini, local Ollama models, etc.) — with **zero API keys** and **zero cost inside Obsidian**.

Instead of reading a static wall of text explaining a function and forgetting it a week later, have your AI output a ```` ```walkthrough ```` block and save a permanent interactive animation inside your vault.

### Recommended 3-Step AI Workflow

1. **Select** any tricky code snippet in an Obsidian note (or copy code from a GitHub repo / textbook).
2. Open the **Command Palette** (`Ctrl+P` / `Cmd+P`) and run:
   **`Code Walkthrough: Copy AI prompt to explain selected code as a walkthrough`**
3. **Paste** the copied prompt into ChatGPT, Claude, or Gemini, then paste the returned ```` ```walkthrough ```` block back into your note.

### Universal AI Prompt (Copy & Paste)

````text
Explain the following code by generating a single Obsidian ```walkthrough fenced code block.

Strict rules:
1. Structure in 3 exact sections:
```walkthrough
lang: <language id, e.g. python, typescript, c, rust, go, java, sql, bash>
title: <short descriptive title>
---code---
<exact source code cleanly indented>
---steps---
- line: <1-based line number, range "4-6", or array [2, 5]>
  badge: <1-3 word phase tag>
  vars: { key: value }
  note: "<concise 1-2 sentence explanation>"
```
2. Keep `---steps---` valid YAML: always wrap strings containing `: `, `[`, `]`, `{`, `}`, `#`, arrows, or quotes in double quotes.
3. Add `output: ["line"]` only on steps that print or return a visible result.
4. Add visualizers (`array`, `stack`, `queue`, `linkedList`, `graph`) only when they clarify the data flow.
5. Output ONLY the ```walkthrough block.

Code to explain:
[PASTE YOUR CODE HERE]
````

### Where This Shines

- **Studying Algorithms & CS Courses**: Ask AI to trace *Binary Search*, *Dijkstra*, *DFS/BFS*, *Dynamic Programming*, or *C pointer arithmetic* with live arrays and graphs before exams.
- **Understanding Legacy Code & Pull Requests**: Paste an unfamiliar 30-line handler and step through every branch and variable mutation visually.
- **Teaching & Writing Documentation**: Share notes where readers or students can actively step through code rather than passively reading paragraphs.
- **Learning New Languages (Rust, Go, SQL, Bash)**: Trace SQL logical execution order (`FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY`), Rust sliding windows, or Bash pipelines without leaving your vault.

---

## Command Palette Commands

- `Copy AI prompt to explain selected code as a walkthrough`
- `Insert walkthrough template: binary search (array)`
- `Insert walkthrough template: BFS (graph and queue)`
- `Insert walkthrough template: reverse linked list`
- `Insert walkthrough template: valid parentheses (stack)`

---

## Settings

- **Playback speed (ms per step)**: Default Play interval (`400ms – 3000ms`).
- **Loop playback automatically**: Restart at step 1 when Play finishes.
- **Show code line numbers**: Toggle line numbers in the code gutter.
- **Compact mode**: Tighter spacing for split panes or narrow columns.

---

## Installation

### From Obsidian Community Plugins
1. Open **Settings → Community plugins → Browse**.
2. Search for **Code Walkthrough for AI**.
3. Install and enable the plugin.

### Manual Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](../../releases/latest).
2. Place them inside `<YourVault>/.obsidian/plugins/code-walkthrough/`.
3. Reload Obsidian and enable **Code Walkthrough for AI** in **Settings → Community plugins**.

## Building from Source

```bash
npm install
npm run build
```

## Author & License

Created by [TheoCerveraLede](https://github.com/TheoCerveraLede) — issues, feedback, and contributions are welcome on [GitHub](https://github.com/TheoCerveraLede/obsidian-code-walkthrough).

MIT © [TheoCerveraLede](https://github.com/TheoCerveraLede)

// src/main.ts
import { Editor, Notice, Plugin } from "obsidian";
import { buildAiWalkthroughPrompt } from "./aiPrompt";
import { parseWalkthroughBlock } from "./parser";
import { renderErrorCard, WalkthroughRenderChild } from "./renderer";
import { CodeWalkthroughSettingTab, DEFAULT_SETTINGS } from "./settings";
import {
  BALANCED_PARENS_STACK_TEMPLATE,
  BFS_GRAPH_TEMPLATE,
  BINARY_SEARCH_TEMPLATE,
  REVERSE_LINKED_LIST_TEMPLATE,
} from "./templates";
import type { CodeWalkthroughSettings } from "./types";

export default class CodeWalkthroughPlugin extends Plugin {
  settings: CodeWalkthroughSettings = { ...DEFAULT_SETTINGS };

  async onload(): Promise<void> {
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
      editorCallback: (editor: Editor) => {
        const selected = editor.getSelection().trim();
        const prompt = buildAiWalkthroughPrompt(selected);
        void navigator.clipboard
          .writeText(prompt)
          .then(() => {
            new Notice(
              selected
                ? "Copied AI walkthrough prompt with your selected code!"
                : "Copied blank AI walkthrough prompt — paste your code and send to any AI."
            );
          })
          .catch(() => {
            new Notice("Unable to access clipboard. Check OS/Obsidian clipboard permissions.");
          });
      },
    });

    this.addCommand({
      id: "insert-walkthrough-binary-search",
      name: "Insert walkthrough template: binary search (array)",
      editorCallback: (editor: Editor) => {
        editor.replaceSelection(BINARY_SEARCH_TEMPLATE);
      },
    });

    this.addCommand({
      id: "insert-walkthrough-bfs-graph",
      name: "Insert walkthrough template: BFS (graph and queue)",
      editorCallback: (editor: Editor) => {
        editor.replaceSelection(BFS_GRAPH_TEMPLATE);
      },
    });

    this.addCommand({
      id: "insert-walkthrough-linked-list",
      name: "Insert walkthrough template: reverse linked list",
      editorCallback: (editor: Editor) => {
        editor.replaceSelection(REVERSE_LINKED_LIST_TEMPLATE);
      },
    });

    this.addCommand({
      id: "insert-walkthrough-stack",
      name: "Insert walkthrough template: valid parentheses (stack)",
      editorCallback: (editor: Editor) => {
        editor.replaceSelection(BALANCED_PARENS_STACK_TEMPLATE);
      },
    });

    this.addSettingTab(new CodeWalkthroughSettingTab(this.app, this));
  }

  async loadSettings(): Promise<void> {
    const loaded = (await this.loadData()) as Partial<CodeWalkthroughSettings> | null;
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...(loaded ?? {}),
    };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }
}

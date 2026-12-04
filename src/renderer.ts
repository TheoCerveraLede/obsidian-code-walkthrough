// src/renderer.ts
import { MarkdownRenderChild } from "obsidian";
import { renderHighlightedLine } from "./highlighter";
import { formatValue } from "./parser";
import type { CodeWalkthroughSettings, WalkthroughSpec, WalkthroughStep } from "./types";
import { renderStepVisuals } from "./visualizers";

const SPEED_MULTIPLIERS = [1, 1.5, 2, 0.5] as const;

export function renderErrorCard(container: HTMLElement, message: string): void {
  container.empty();
  const card = container.createDiv({ cls: "cw-error-card" });
  card.createDiv({ cls: "cw-error-title", text: "Code Walkthrough syntax error" });
  card.createDiv({ cls: "cw-error-message", text: message });
}

export class WalkthroughRenderChild extends MarkdownRenderChild {
  private readonly spec: WalkthroughSpec;
  private readonly getSettings: () => CodeWalkthroughSettings;

  private currentIndex = 0;
  private isPlaying = false;
  private speedIdx = 0;
  private timerId: number | null = null;

  private rootEl!: HTMLElement;
  private stepCounterEl!: HTMLElement;
  private speedBtnEl!: HTMLButtonElement;
  private playBtnEl!: HTMLButtonElement;
  private prevBtnEl!: HTMLButtonElement;
  private nextBtnEl!: HTMLButtonElement;
  private resetBtnEl!: HTMLButtonElement;
  private endBtnEl!: HTMLButtonElement;
  private codeRows: HTMLElement[] = [];
  private rightPaneEl!: HTMLElement;
  private noteBannerEl!: HTMLElement;
  private progressDots: HTMLButtonElement[] = [];
  private progressFillEl!: HTMLElement;

  constructor(
    containerEl: HTMLElement,
    spec: WalkthroughSpec,
    getSettings: () => CodeWalkthroughSettings
  ) {
    super(containerEl);
    this.spec = spec;
    this.getSettings = getSettings;
  }

  onload(): void {
    this.buildShell();
    this.renderStep();
  }

  onunload(): void {
    this.stopPlayback();
  }

  private buildShell(): void {
    this.containerEl.empty();
    const settings = this.getSettings();

    this.rootEl = this.containerEl.createDiv({
      cls: settings.compactMode ? "cw-card is-compact" : "cw-card",
    });
    this.rootEl.setAttr("tabindex", "0");
    this.rootEl.setAttr("aria-label", `Code walkthrough: ${this.spec.title}`);

    this.registerDomEvent(this.rootEl, "keydown", (ev: KeyboardEvent) => {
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

    // Header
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
      type: "button",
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

    // Main split body
    const body = this.rootEl.createDiv({ cls: "cw-body" });

    // Code pane
    const codePane = body.createDiv({ cls: "cw-code-pane" });
    const codePre = codePane.createDiv({ cls: "cw-code-lines" });
    this.codeRows = this.spec.codeLines.map((lineText, idx) => {
      const lineNum = idx + 1;
      const row = codePre.createDiv({ cls: "cw-code-line" });

      if (settings.showLineNumbers) {
        row.createSpan({ cls: "cw-line-num", text: String(lineNum) });
      }
      row.createSpan({ cls: "cw-line-marker", text: "▶" });

      const contentEl = row.createSpan({ cls: "cw-line-content" });
      renderHighlightedLine(contentEl, lineText, this.spec.lang);

      // Clicking a code line jumps to the first step that visits that line
      this.registerDomEvent(row, "click", () => {
        const matchIdx = this.spec.steps.findIndex((s) => s.lines.includes(lineNum));
        if (matchIdx !== -1) {
          this.stopPlayback();
          this.goToStep(matchIdx);
        }
      });

      return row;
    });

    // State & Visualizer pane
    this.rightPaneEl = body.createDiv({ cls: "cw-state-pane" });

    // Explanation banner
    this.noteBannerEl = this.rootEl.createDiv({ cls: "cw-note-banner" });

    // Progress bar + controls footer
    const footer = this.rootEl.createDiv({ cls: "cw-footer" });

    const controls = footer.createDiv({ cls: "cw-controls" });
    this.resetBtnEl = this.makeControlBtn(controls, "⏮", "First step (Home)", () => {
      this.stopPlayback();
      this.goToStep(0);
    });
    this.prevBtnEl = this.makeControlBtn(controls, "◀ Prev", "Previous step (←)", () => {
      this.stopPlayback();
      this.stepPrev();
    });
    this.playBtnEl = this.makeControlBtn(controls, "▶ Play", "Play / Pause (Space)", () => {
      this.togglePlay();
    });
    this.playBtnEl.addClass("is-primary");

    this.nextBtnEl = this.makeControlBtn(controls, "Next ▶", "Next step (→)", () => {
      this.stopPlayback();
      this.stepNext();
    });
    this.endBtnEl = this.makeControlBtn(controls, "⏭", "Last step (End)", () => {
      this.stopPlayback();
      this.goToStep(this.spec.steps.length - 1);
    });
    footer.createSpan({ cls: "cw-kbd-hint", text: "← → Space" });

    const timeline = footer.createDiv({ cls: "cw-timeline" });
    const track = timeline.createDiv({ cls: "cw-progress-track" });
    this.progressFillEl = track.createDiv({ cls: "cw-progress-fill" });

    const dotsRow = timeline.createDiv({ cls: "cw-dots-row" });
    this.progressDots = this.spec.steps.map((_, idx) => {
      const dot = dotsRow.createEl("button", {
        cls: "cw-step-dot",
        type: "button",
      });
      dot.setAttr("aria-label", `Jump to step ${idx + 1}`);
      this.registerDomEvent(dot, "click", () => {
        this.stopPlayback();
        this.goToStep(idx);
      });
      return dot;
    });
  }

  private makeControlBtn(
    parent: HTMLElement,
    label: string,
    ariaLabel: string,
    onClick: () => void
  ): HTMLButtonElement {
    const btn = parent.createEl("button", {
      cls: "cw-ctrl-btn",
      text: label,
      type: "button",
    });
    btn.setAttr("aria-label", ariaLabel);
    this.registerDomEvent(btn, "click", onClick);
    return btn;
  }

  private goToStep(index: number): void {
    const clamped = Math.max(0, Math.min(this.spec.steps.length - 1, index));
    this.currentIndex = clamped;
    this.renderStep();
  }

  private stepNext(): void {
    if (this.currentIndex < this.spec.steps.length - 1) {
      this.goToStep(this.currentIndex + 1);
    } else if (this.getSettings().autoLoop && this.isPlaying) {
      this.goToStep(0);
    } else {
      this.stopPlayback();
    }
  }

  private stepPrev(): void {
    if (this.currentIndex > 0) {
      this.goToStep(this.currentIndex - 1);
    }
  }

  private togglePlay(): void {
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

  private startPlayback(): void {
    this.clearTimer();
    this.isPlaying = true;
    this.rootEl.addClass("is-playing");
    this.playBtnEl.setText("⏸ Pause");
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

  private stopPlayback(): void {
    this.clearTimer();
    this.rootEl.removeClass("is-playing");
    if (this.isPlaying) {
      this.isPlaying = false;
      this.playBtnEl.setText("▶ Play");
      this.playBtnEl.removeClass("is-playing");
    }
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private renderStep(): void {
    const step = this.spec.steps[this.currentIndex];
    const prevStep = this.currentIndex > 0 ? this.spec.steps[this.currentIndex - 1] : undefined;
    const total = this.spec.steps.length;

    // 1. Update counter & controls disabled state
    this.stepCounterEl.setText(`Step ${this.currentIndex + 1} / ${total}`);
    this.resetBtnEl.disabled = this.currentIndex === 0;
    this.prevBtnEl.disabled = this.currentIndex === 0;
    this.nextBtnEl.disabled = this.currentIndex === total - 1;
    this.endBtnEl.disabled = this.currentIndex === total - 1;

    // 2. Highlight active code line(s)
    const activeSet = new Set(step.lines);
    this.codeRows.forEach((row, idx) => {
      if (activeSet.has(idx + 1)) {
        row.addClass("is-active");
      } else {
        row.removeClass("is-active");
      }
    });

    // 3. Render right pane (visualizers, variables, output)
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
        text: "No variables or structures modified on this step.",
      });
    }

    // 4. Render explanation note banner
    this.noteBannerEl.empty();
    if (step.badge) {
      this.noteBannerEl.createSpan({ cls: "cw-step-badge", text: step.badge });
    }
    this.noteBannerEl.createSpan({
      cls: "cw-step-note",
      text: step.note ?? "Follow the highlighted line and state changes.",
    });

    // 5. Update progress fill and step dots
    const pct = total > 1 ? (this.currentIndex / (total - 1)) * 100 : 100;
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

  private renderVariablesSection(
    container: HTMLElement,
    vars: Record<string, unknown>,
    prevVars: Record<string, unknown> | undefined
  ): void {
    const block = container.createDiv({ cls: "cw-viz-block cw-vars-block" });
    const header = block.createDiv({ cls: "cw-viz-header" });
    header.createSpan({ cls: "cw-viz-title", text: "Variables" });

    const grid = block.createDiv({ cls: "cw-vars-grid" });
    for (const [key, rawVal] of Object.entries(vars)) {
      const currText = formatValue(rawVal);
      const hadPrev = prevVars !== undefined && Object.prototype.hasOwnProperty.call(prevVars, key);
      const prevText = hadPrev ? formatValue(prevVars[key]) : undefined;
      const isNew = prevVars !== undefined && !hadPrev;
      const isModified = prevText !== undefined && prevText !== currText;

      const rowCls = isNew || isModified ? "cw-var-chip is-changed" : "cw-var-chip";
      const chip = grid.createDiv({ cls: rowCls });
      chip.createSpan({ cls: "cw-var-name", text: key });

      const valGroup = chip.createDiv({ cls: "cw-var-val-group" });
      if (isModified && prevText !== undefined) {
        valGroup.createSpan({ cls: "cw-var-prev-val", text: prevText });
        valGroup.createSpan({ cls: "cw-var-arrow", text: "→" });
      } else if (isNew) {
        valGroup.createSpan({ cls: "cw-var-new-tag", text: "new" });
      }
      valGroup.createSpan({ cls: "cw-var-val", text: currText });
    }
  }

  private renderOutputSection(container: HTMLElement, lines: string[]): void {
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
}

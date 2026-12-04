// src/settings.ts
import { App, PluginSettingTab, Setting } from "obsidian";
import type CodeWalkthroughPlugin from "./main";
import type { CodeWalkthroughSettings } from "./types";

export const DEFAULT_SETTINGS: CodeWalkthroughSettings = {
  defaultSpeedMs: 1200,
  autoLoop: false,
  showLineNumbers: true,
  compactMode: false,
};

export class CodeWalkthroughSettingTab extends PluginSettingTab {
  private readonly plugin: CodeWalkthroughPlugin;

  constructor(app: App, plugin: CodeWalkthroughPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Playback speed (ms per step)")
      .setDesc("Default interval between steps during play mode (unless overridden in the block header).")
      .addSlider((slider) => {
        slider
          .setLimits(400, 3000, 100)
          .setValue(this.plugin.settings.defaultSpeedMs)
          .setDynamicTooltip();

        slider.sliderEl.addEventListener("input", () => {
          this.plugin.settings.defaultSpeedMs = slider.getValue();
          void this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("Loop playback automatically")
      .setDesc("Restart from step 1 after reaching the end during automatic playback.")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.autoLoop).onChange(async (value) => {
          this.plugin.settings.autoLoop = value;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("Show code line numbers")
      .setDesc("Display line numbers in the walkthrough code gutter.")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.showLineNumbers).onChange(async (value) => {
          this.plugin.settings.showLineNumbers = value;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("Compact mode")
      .setDesc("Use tighter spacing inside walkthrough cards (useful for split panes or narrow columns).")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.compactMode).onChange(async (value) => {
          this.plugin.settings.compactMode = value;
          await this.plugin.saveSettings();
        });
      });
  }
}

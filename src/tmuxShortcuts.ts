import { spawnSync } from "node:child_process";
import type { Item, ShortcutLabel } from "./types";

export type TmuxKeyTableOutput = {
  root: string[];
  prefix: string[];
};

export type ShortcutMap = Record<string, ShortcutLabel[]>;

function normalizeCommand(command: string): string {
  return command.replace(/\\;/g, ";").replace(/["']/g, "").replace(/\s+/g, " ").trim();
}

function unescapeKey(key: string): string {
  return key.replace(/^\\(?=.)/, "");
}

function parseBinding(line: string, prefix: boolean): { key: string; command: string } | null {
  const match = /^bind-key\s+(?:-\S+\s+)*-T\s+\S+\s+(?<key>\S+)\s+(?<command>.+)$/.exec(line);
  const key = match?.groups?.key;
  const command = match?.groups?.command;
  if (!key || !command) return null;
  if (key.includes("Mouse") || key.startsWith("Wheel")) return null;
  if (command.startsWith("display-menu ")) return null;
  return { key: unescapeKey(key), command: normalizeCommand(command) };
}

function tmuxActionCommand(item: Item): string | null {
  if (!("tmux" in item.action)) return null;
  return normalizeCommand(item.action.tmux);
}

export function shortcutsForItems(items: Item[], output: TmuxKeyTableOutput): ShortcutMap {
  const byCommand = new Map<string, string[]>();
  for (const item of items) {
    const command = tmuxActionCommand(item);
    if (!command) continue;
    const titles = byCommand.get(command) ?? [];
    titles.push(item.title);
    byCommand.set(command, titles);
  }

  const result: ShortcutMap = {};
  const collect = (lines: string[], prefix: boolean) => {
    for (const line of lines) {
      const binding = parseBinding(line, prefix);
      if (!binding) continue;
      const titles = byCommand.get(binding.command);
      if (!titles) continue;
      for (const title of titles) {
        const labels = result[title] ?? [];
        labels.push({ key: binding.key, prefix });
        result[title] = labels;
      }
    }
  };

  collect(output.root, false);
  collect(output.prefix, true);
  return result;
}

function listKeys(table: "root" | "prefix"): string[] {
  const result = spawnSync("tmux", ["list-keys", "-T", table], {
    stdio: ["ignore", "pipe", "ignore"],
    timeout: 1_000,
  });
  if (result.status !== 0) return [];
  return result.stdout
    .toString()
    .split("\n")
    .filter((line) => line.length > 0);
}

export function runtimeShortcutsForItems(items: Item[]): ShortcutMap {
  return shortcutsForItems(items, {
    root: listKeys("root"),
    prefix: listKeys("prefix"),
  });
}

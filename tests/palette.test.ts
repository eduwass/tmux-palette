import { describe, expect, test } from "bun:test";
import { applyUserOverrides, formatShortcutLabels } from "../src/palette";
import { userDisplay } from "../src/userConfig";
import type { Item } from "../src/types";

const action = { shell: ":" } as const;

function item(fields: Partial<Item>): Item {
  return { title: "Split Horizontal", action, ...fields };
}

describe("applyUserOverrides", () => {
  test("hides discovered shortcuts unless shortcut display is enabled", () => {
    const [hidden] = applyUserOverrides([item({})], {
      aliases: {},
      runtimeShortcuts: { "Split Horizontal": [{ key: "%", prefix: true }] },
      shortcuts: {},
      showShortcuts: false,
    });
    const [shown] = applyUserOverrides([item({})], {
      aliases: {},
      runtimeShortcuts: { "Split Horizontal": [{ key: "%", prefix: true }] },
      shortcuts: {},
      showShortcuts: true,
    });

    expect(hidden?.shortcut).toBeUndefined();
    expect(shown?.shortcut).toBe("prefix + %");
  });

  test("shows no shortcut when runtime discovery has no match", () => {
    const [overridden] = applyUserOverrides([item({})], {
      aliases: {},
      runtimeShortcuts: {},
      shortcuts: {},
      showShortcuts: true,
    });

    expect(overridden?.shortcut).toBeUndefined();
  });

  test("keeps explicit item shortcuts visible without enabling defaults", () => {
    const [overridden] = applyUserOverrides([item({ shortcut: "Cmd+D" })], {
      aliases: {},
      shortcuts: {},
      showShortcuts: false,
    });

    expect(overridden?.shortcut).toBe("Cmd+D");
  });

  test("lets user shortcut labels override explicit and discovered labels", () => {
    const [overridden] = applyUserOverrides([item({ shortcut: "Cmd+D" })], {
      aliases: {},
      runtimeShortcuts: { "Split Horizontal": [{ key: "%", prefix: true }] },
      shortcuts: { "Split Horizontal": "Prefix+|" },
      showShortcuts: true,
    });

    expect(overridden?.shortcut).toBe("Prefix+|");
  });
});

describe("formatShortcutLabels", () => {
  test("distinguishes prefix-table and root-table shortcuts", () => {
    expect(
      formatShortcutLabels([
        { key: "C-Space", prefix: false },
        { key: "%", prefix: true },
      ]),
    ).toBe("C-Space, prefix + %");
  });

  test("shows two shortcuts and summarizes overflow", () => {
    expect(
      formatShortcutLabels([
        { key: "n", prefix: true },
        { key: "C-n", prefix: true },
        { key: "M-n", prefix: true },
      ]),
    ).toBe("prefix + n, prefix + C-n, +1");
  });
});

describe("userDisplay", () => {
  test("uses TMUX_PALETTE_SHOW_SHORTCUTS when set", () => {
    const previous = process.env.TMUX_PALETTE_SHOW_SHORTCUTS;
    process.env.TMUX_PALETTE_SHOW_SHORTCUTS = "1";

    try {
      expect(userDisplay().showShortcuts).toBe(true);
    } finally {
      if (previous === undefined) delete process.env.TMUX_PALETTE_SHOW_SHORTCUTS;
      else process.env.TMUX_PALETTE_SHOW_SHORTCUTS = previous;
    }
  });

  test("accepts tmux-style false values in TMUX_PALETTE_SHOW_SHORTCUTS", () => {
    const previous = process.env.TMUX_PALETTE_SHOW_SHORTCUTS;
    process.env.TMUX_PALETTE_SHOW_SHORTCUTS = "off";

    try {
      expect(userDisplay().showShortcuts).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.TMUX_PALETTE_SHOW_SHORTCUTS;
      else process.env.TMUX_PALETTE_SHOW_SHORTCUTS = previous;
    }
  });
});

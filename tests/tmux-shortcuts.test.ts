import { describe, expect, test } from "bun:test";
import { shortcutsForItems } from "../src/tmuxShortcuts";
import type { Item } from "../src/types";

const shellAction = { shell: ":" } as const;

function tmuxItem(title: string, tmux: string): Item {
  return { title, action: { tmux } };
}

describe("shortcutsForItems", () => {
  test("discovers prefix and root shortcuts from live tmux list-keys output", () => {
    const items = [
      tmuxItem("Split Horizontal", "split-window -h -c '#{pane_current_path}'"),
      tmuxItem("Open Palette", "run-shell /tmp/tmux-palette/bin/tmux-palette.sh"),
    ];

    expect(
      shortcutsForItems(items, {
        prefix: [
          'bind-key    -T prefix \\%      split-window -h -c "#{pane_current_path}"',
          'bind-key    -T prefix h       split-window -h -c "#{pane_current_path}"',
        ],
        root: [
          "bind-key  -T root C-Space                   run-shell /tmp/tmux-palette/bin/tmux-palette.sh",
        ],
      }),
    ).toEqual({
      "Split Horizontal": [
        { key: "%", prefix: true },
        { key: "h", prefix: true },
      ],
      "Open Palette": [{ key: "C-Space", prefix: false }],
    });
  });

  test("does not infer shortcuts from menu commands that merely contain matching text", () => {
    const items = [tmuxItem("Split Horizontal", "split-window -h")];

    expect(
      shortcutsForItems(items, {
        prefix: [
          'bind-key    -T prefix >       display-menu "Horizontal Split" h { split-window -h }',
        ],
        root: [],
      }),
    ).toEqual({});
  });

  test("ignores mouse and wheel bindings", () => {
    const items = [tmuxItem("Next Window", "next-window")];

    expect(
      shortcutsForItems(items, {
        prefix: ["bind-key    -T prefix n       next-window"],
        root: [
          "bind-key  -T root WheelDownStatus           next-window",
          "bind-key  -T root MouseDown1Status          next-window",
        ],
      }),
    ).toEqual({
      "Next Window": [{ key: "n", prefix: true }],
    });
  });

  test("ignores non-tmux items", () => {
    const items: Item[] = [{ title: "Custom Shell", action: shellAction }];

    expect(
      shortcutsForItems(items, {
        prefix: ["bind-key    -T prefix c       new-window"],
        root: [],
      }),
    ).toEqual({});
  });
});

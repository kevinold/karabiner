import fs from "fs";
import { KarabinerRules, KeyCode, ModifiersKeys, To } from "./types";
import {
  createHyperSubLayers,
  createModes,
  app,
  open,
  rectangle,
  indicator,
  setVar,
  varIf,
} from "./utils";

// ---- Mouse mode (Hyper+M): keyboard pointer control, zero-hold drag via cliclick ----
const CLICLICK = "/opt/homebrew/bin/cliclick"; // Karabiner's shell has a minimal PATH
const cli = (cmd: string): To => ({ shell_command: `${CLICLICK} ${cmd}` });
// Free movement = Karabiner mouse_key (HID, key-repeats natively, f/g multipliers).
// Latched drag = cliclick drag-moves: the picker only recognises a drag when button
// state and motion come from the same (CGEvent) source, and Karabiner does not
// key-repeat shell commands, so key-down starts a loop that key-up stops.
// ponytail: flag-file loop; iteration cap guards a lost key-up. Tune to taste (plan Q3).
const MOUSE_STEP = 1536;
const DRAG_FLAG = "/tmp/karabiner-drag";
const DIRS: Record<"h" | "j" | "k" | "l", [number, number]> = {
  h: [-1, 0],
  j: [0, 1],
  k: [0, -1],
  l: [1, 0],
};
// while dragging, f/g are read as variables (mouse_key multipliers don't apply)
const DRAG_PX = [
  { conditions: [varIf("mouse_slow", 1)], px: 3 },
  { conditions: [varIf("mouse_slow", 0), varIf("mouse_fast", 1)], px: 60 },
  { conditions: [varIf("mouse_slow", 0), varIf("mouse_fast", 0)], px: 15 },
];
const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
const move = (key: keyof typeof DIRS) => {
  const [dx, dy] = DIRS[key];
  return [
    ...DRAG_PX.map(({ conditions, px }) => ({
      conditions: [varIf("mouse_drag", 1), ...conditions],
      to: [
        {
          shell_command: `touch ${DRAG_FLAG}-${key}; (for i in $(seq 200); do ${CLICLICK} dm:${sign(
            dx * px
          )},${sign(
            dy * px
          )}; [ -e ${DRAG_FLAG}-${key} ] || break; sleep 0.03; done) &`,
        },
      ],
      to_after_key_up: [{ shell_command: `rm -f ${DRAG_FLAG}-${key}` }],
    })),
    {
      conditions: [varIf("mouse_drag", 0)],
      to: [
        {
          mouse_key: {
            x: dx * MOUSE_STEP || undefined,
            y: dy * MOUSE_STEP || undefined,
          },
        },
      ],
    },
  ];
};
// held while moving: f = precision, g = fast; sets both the mouse_key multiplier
// (free movement) and a variable (drag loop step size)
const speed = (name: string, speed_multiplier: number) => ({
  to: [{ mouse_key: { speed_multiplier } }, setVar(name, 1)],
  to_after_key_up: [setVar(name, 0)],
});
const releaseDrag: To[] = [
  { shell_command: `rm -f ${DRAG_FLAG}-*; ${CLICLICK} du:.` },
  setVar("mouse_drag", 0),
];
const MOUSE_HELP =
  "MOUSE — hjkl move · f slow · g fast · v latch drag · b release · space click · u/n scroll · Esc exit";
// Hyper+P A sets mouse_capture=1 and enters mouse mode; releasing the drag then
// exits the mode too, so a region capture is: Caps+P A · v · hjkl · b · ⌘V.
const enterMouseMode: To[] = [
  setVar("mouse_mode", 1),
  setVar("select_mode", 0),
  indicator(MOUSE_HELP),
];
const exitMouseMode: To[] = [
  setVar("mouse_mode", 0),
  setVar("mouse_capture", 0),
  indicator(""),
];

// ---- Select mode (Hyper+X): vim-visual selection without holding Shift ----
const sel = (key_code: KeyCode, ...modifiers: ModifiersKeys[]): To => ({
  key_code,
  modifiers: [...modifiers, "left_shift"],
});

const rules: KarabinerRules[] = [
  // Define the Hyper key itself
  {
    description: "Hyper Key (⌃⌥⇧⌘)",
    manipulators: [
      {
        description: "Caps Lock -> Hyper Key",
        from: {
          key_code: "caps_lock",
          modifiers: {
            optional: ["any"],
          },
        },
        to: [setVar("hyper", 1)],
        to_after_key_up: [setVar("hyper", 0)],
        to_if_alone: [
          {
            key_code: "escape",
          },
        ],
        type: "basic",
      },
      {
        type: "basic",
        description: "Disable CMD + Tab to force Hyper Key usage",
        from: {
          key_code: "tab",
          modifiers: {
            mandatory: ["left_command"],
          },
        },
        to: [
          {
            key_code: "tab",
          },
        ],
      },
      {
        type: "basic",
        description: "Disable CMD + Tilde to force Hyper Key usage",
        from: {
          key_code: "grave_accent_and_tilde",
          modifiers: {
            mandatory: ["left_command"],
          },
        },
        to: [
          {
            key_code: "grave_accent_and_tilde",
          },
        ],
      },
    ],
  },
  ...createHyperSubLayers({
    spacebar: open(
      "raycast://extensions/stellate/mxstbr-commands/create-notion-todo"
    ),
    // b = "B"rowse
    b: {
      a: open("https://aistudio.google.com"),
      t: open("https://twitter.com"),
      y: open("https://news.ycombinator.com"),
      f: open("https://facebook.com"),
      r: open("https://reddit.com"),
    },
    // o = "Open" applications
    o: {
      1: app("1Password"),
      b: app("Obsidian"),
      c: app("Claude"),
      d: app("Todoist"),
      e: app("Zed"),
      f: app("Finder"),
      g: app("Google Chrome"),
      i: app("iMessage"),
      // Outloo'k'
      k: app("Outlook"),
      m: app("Gmail"),
      s: app("Slack"),
      t: app("TablePlus"),
      v: app("Visual Studio Code"),
      w: app("WezTerm"),
      z: app("zoom.us"),
    },

    // TODO: This doesn't quite work yet.
    // l = "Layouts" via Raycast's custom window management
    // l: {
    //   // Coding layout
    //   c: shell`
    //     open -a "Visual Studio Code.app"
    //     sleep 0.2
    //     open -g "raycast://customWindowManagementCommand?position=topLeft&relativeWidth=0.5"

    //     open -a "Terminal.app"
    //     sleep 0.2
    //     open -g "raycast://customWindowManagementCommand?position=topRight&relativeWidth=0.5"
    //   `,
    // },

    // w = "Window" via rectangle.app
    w: {
      semicolon: {
        description: "Window: Hide",
        to: [
          {
            key_code: "h",
            modifiers: ["right_command"],
          },
        ],
      },
      y: rectangle("previous-display"),
      o: rectangle("next-display"),
      k: rectangle("top-half"),
      j: rectangle("bottom-half"),
      h: rectangle("left-half"),
      l: rectangle("right-half"),
      f: rectangle("maximize"),
      u: {
        description: "Window: Previous Tab",
        to: [
          {
            key_code: "tab",
            modifiers: ["right_control", "right_shift"],
          },
        ],
      },
      i: {
        description: "Window: Next Tab",
        to: [
          {
            key_code: "tab",
            modifiers: ["right_control"],
          },
        ],
      },
      n: {
        description: "Window: Next Window",
        to: [
          {
            key_code: "grave_accent_and_tilde",
            modifiers: ["right_command"],
          },
        ],
      },
      b: {
        description: "Window: Back",
        to: [
          {
            key_code: "open_bracket",
            modifiers: ["right_command"],
          },
        ],
      },
      // Note: No literal connection. Both f and n are already taken.
      m: {
        description: "Window: Forward",
        to: [
          {
            key_code: "close_bracket",
            modifiers: ["right_command"],
          },
        ],
      },
    },

    // s = "System"
    s: {
      u: {
        to: [
          {
            key_code: "volume_increment",
          },
        ],
      },
      j: {
        to: [
          {
            key_code: "volume_decrement",
          },
        ],
      },
      i: {
        to: [
          {
            key_code: "display_brightness_increment",
          },
        ],
      },
      k: {
        to: [
          {
            key_code: "display_brightness_decrement",
          },
        ],
      },
      l: {
        to: [
          {
            key_code: "q",
            modifiers: ["right_control", "right_command"],
          },
        ],
      },
      p: {
        to: [
          {
            key_code: "play_or_pause",
          },
        ],
      },
      semicolon: {
        to: [
          {
            key_code: "fastforward",
          },
        ],
      },
      e: open(
        `raycast://extensions/thomas/elgato-key-light/toggle?launchType=background`
      ),
      // "D"o not disturb toggle
      d: open(
        `raycast://extensions/yakitrak/do-not-disturb/toggle?launchType=background`
      ),
      // "T"heme
      t: open(`raycast://extensions/raycast/system/toggle-system-appearance`),
      c: open("raycast://extensions/raycast/system/open-camera"),
      // 'v'oice
      v: {
        to: [
          {
            key_code: "spacebar",
            modifiers: ["left_option"],
          },
        ],
      },
    },

    // v = "moVe" which isn't "m" because we want it to be on the left hand
    // so that hjkl work like they do in vim
    v: {
      h: {
        to: [{ key_code: "left_arrow" }],
      },
      j: {
        to: [{ key_code: "down_arrow" }],
      },
      k: {
        to: [{ key_code: "up_arrow" }],
      },
      l: {
        to: [{ key_code: "right_arrow" }],
      },
      // Magicmove via homerow.app
      m: {
        to: [{ key_code: "f", modifiers: ["right_control"] }],
        // TODO: Trigger Vim Easymotion when VSCode is focused
      },
      // Scroll mode via homerow.app
      s: {
        to: [{ key_code: "j", modifiers: ["right_control"] }],
      },
      d: {
        to: [{ key_code: "d", modifiers: ["right_shift", "right_command"] }],
      },
      u: {
        to: [{ key_code: "page_down" }],
      },
      i: {
        to: [{ key_code: "page_up" }],
      },
    },

    // c = Musi*c* which isn't "m" because we want it to be on the left hand
    c: {
      p: {
        to: [{ key_code: "play_or_pause" }],
      },
      n: {
        to: [{ key_code: "fastforward" }],
      },
      b: {
        to: [{ key_code: "rewind" }],
      },
    },

    // p = "Picture" (screenshots → clipboard via Shottr; region/OCR pickers enter
    // mouse mode so the drag is v · hjkl · b, and b exits the mode again)
    p: {
      a: {
        description: "Screenshot: area → clipboard (Shottr, then mouse mode)",
        to: [
          { shell_command: `open "shottr://grab/area?then=copy"` },
          setVar("mouse_capture", 1),
          ...enterMouseMode,
        ],
      },
      w: open(`"shottr://grab/window?then=copy"`),
      r: open(`"shottr://grab/repeat?then=copy"`),
      t: {
        description:
          "Screenshot: OCR text → clipboard (Shottr, then mouse mode)",
        to: [
          { shell_command: `open "shottr://ocr"` },
          setVar("mouse_capture", 1),
          ...enterMouseMode,
        ],
      },
    },

    // r = "Raycast"
    r: {
      c: open("raycast://extensions/thomas/color-picker/pick-color"),
      n: open("raycast://script-commands/dismiss-notifications"),
      l: open(
        "raycast://extensions/stellate/mxstbr-commands/create-mxs-is-shortlink"
      ),
      e: open(
        "raycast://extensions/raycast/emoji-symbols/search-emoji-symbols"
      ),
      p: open("raycast://extensions/raycast/raycast/confetti"),
      a: open("raycast://extensions/raycast/raycast-ai/ai-chat"),
      s: open("raycast://extensions/peduarte/silent-mention/index"),
      h: open(
        "raycast://extensions/raycast/clipboard-history/clipboard-history"
      ),
      1: open(
        "raycast://extensions/VladCuciureanu/toothpick/connect-favorite-device-1"
      ),
      2: open(
        "raycast://extensions/VladCuciureanu/toothpick/connect-favorite-device-2"
      ),
    },
  }),
  ...createModes({
    mouse_mode: {
      key: "m",
      indicator: MOUSE_HELP,
      onExit: [...releaseDrag, setVar("mouse_capture", 0)],
      keys: {
        h: move("h"),
        j: move("j"),
        k: move("k"),
        l: move("l"),
        f: speed("mouse_slow", 0.25),
        g: speed("mouse_fast", 2.5),
        // Esc during a Hyper+P capture: cancel the picker too (generic Esc only exits the mode)
        escape: {
          description: "Cancel capture and exit mouse mode",
          conditions: [varIf("mouse_capture", 1)],
          to: [...releaseDrag, ...exitMouseMode, { key_code: "escape" }],
        },
        v: {
          description: "Latch left button (drag start)",
          conditions: [varIf("mouse_drag", 0)],
          to: [
            cli("dd:."),
            setVar("mouse_drag", 1),
            indicator("MOUSE · DRAGGING — hjkl move · b release"),
          ],
        },
        b: [
          {
            description: "Release left button and finish capture",
            conditions: [varIf("mouse_drag", 1), varIf("mouse_capture", 1)],
            to: [...releaseDrag, ...exitMouseMode],
          },
          {
            description: "Release left button (drag end)",
            conditions: [varIf("mouse_drag", 1)],
            to: [...releaseDrag, indicator(MOUSE_HELP)],
          },
        ],
        spacebar: { to: [{ pointing_button: "button1" }] },
        u: { to: [{ mouse_key: { vertical_wheel: -32 } }] },
        n: { to: [{ mouse_key: { vertical_wheel: 32 } }] },
      },
    },
    select_mode: {
      key: "x",
      indicator:
        "SELECT — hjkl extend · w/b word · 0/$ line · g/G doc · y copy+exit · Esc",
      keys: {
        h: { to: [sel("left_arrow")] },
        l: { to: [sel("right_arrow")] },
        j: { to: [sel("down_arrow")] },
        k: { to: [sel("up_arrow")] },
        w: { to: [sel("right_arrow", "left_option")] },
        b: { to: [sel("left_arrow", "left_option")] },
        0: { to: [sel("left_arrow", "left_command")] },
        4: { shift: true, to: [sel("right_arrow", "left_command")] }, // $
        g: [
          { shift: true, to: [sel("down_arrow", "left_command")] }, // G
          { to: [sel("up_arrow", "left_command")] },
        ],
        y: {
          description: "Copy selection and exit select mode",
          to: [
            { key_code: "c", modifiers: ["left_command"] },
            setVar("select_mode", 0),
            indicator(""),
          ],
        },
      },
    },
  }),
  {
    description: "Change Backspace to Spacebar when Minecraft is focused",
    manipulators: [
      {
        type: "basic",
        from: {
          key_code: "delete_or_backspace",
        },
        to: [
          {
            key_code: "spacebar",
          },
        ],
        conditions: [
          {
            type: "frontmost_application_if",
            file_paths: [
              "^/Users/mxstbr/Library/Application Support/minecraft/runtime/java-runtime-gamma/mac-os-arm64/java-runtime-gamma/jre.bundle/Contents/Home/bin/java$",
            ],
          },
        ],
      },
    ],
  },
];

fs.writeFileSync(
  "karabiner.json",
  JSON.stringify(
    {
      global: {
        show_in_menu_bar: false,
      },
      profiles: [
        {
          name: "Default",
          // Karabiner writes this itself on first launch; keep it so deploys don't re-prompt.
          virtual_hid_keyboard: { keyboard_type_v2: "ansi" },
          complex_modifications: {
            rules,
          },
        },
      ],
    },
    null,
    2
  )
);

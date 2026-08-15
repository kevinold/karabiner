---
title: RSI Keyboard Modes - Plan
type: feat
date: 2026-08-15
topic: rsi-keyboard-modes
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-brainstorm
execution: code
---

# RSI Keyboard Modes - Plan

## Goal Capsule

- **Objective:** Remove mouse/trackpad drag-and-hold from the user's screenshot and text-copy workflows by adding two latched keyboard modes (mouse mode, select mode) and a screenshot sublayer to the Karabiner config in `rules.ts`, plus README notes for the non-Karabiner enablers.
- **Product authority:** This document's Product Contract. Fixed-region screenshot hotkeys, file-based screenshot flows, Voice Control, and Hammerspoon/Keyboard Maestro chaining are not active scope.
- **Authority hierarchy:** Product Contract > Planning Contract > Implementation Units. Session-settled decisions (labeled) are not re-opened during implementation.
- **Execution profile:** Single-machine personal config; `yarn build` regenerates `karabiner.json`; behavior verified by hand on the running Karabiner instance plus one assertion script over generated JSON.
- **Stop conditions:** Stop and surface if cliclick-driven drag is not recognized by `screencapture -i` after the U3 verification steps (Q1 fallback decision is the user's), or if Karabiner rejects a generated manipulator on load.
- **Open blockers:** None.
- **Product Contract preservation:** restructured, no scope change — R15 generalized to "no drag, at most one keypress" so active-window capture satisfies it; R4/AE1 zero-hold wording scoped to the mouse button (hjkl key-repeat allowed, as in free movement); R18 gains the Screen Recording grant and the CLAUDE.md note; AE6 added for sublayer precedence; Q2/Q4 resolved in place; Dependencies updated for installed tools.

---

## Product Contract

### Summary

Add to `rules.ts`: a **mouse mode** toggled by Hyper+M (hjkl pointer, tap-to-latch drag, click, scroll, speed keys, Esc exit), a **select mode** toggled by Hyper+X (vim-visual selection keys, `y` copies and exits), and a **Hyper+P screenshot sublayer** (region→clipboard, window→clipboard, Shottr repeat-area, Shottr OCR). Document the surrounding macOS/app settings in README.

### Problem Frame

The user has RSI in hands, neck, and back and must minimize mouse and trackpad use — especially sustained click-and-drag. Two daily workflows force it: (1) region screenshots via Cmd+Shift+4 require dragging a crosshair with the button held, then dragging the file from Finder into an app; (2) copying a subset of on-screen text requires a mouse selection drag or a held Shift while arrowing. The existing config already provides Hyper-key sublayers for apps, windows, and arrow movement, but nothing for pointer control, drag, or selection, and every existing action is a held chord rather than a latched mode.

### Key Decisions

- **Modes toggle via Hyper-key commands (Hyper+M mouse, Hyper+X select), not Right Option.** Consistent with existing sublayers; steals no typing key. Governs R1, R9. (session-settled: user-directed — chosen over Right Option toggle from the pasted JSON: right-⌥ typing preserved, one convention.)
- **Drag is zero-hold: tap to latch button down, move, tap to release.** No sustained pressure anywhere. Governs R4. (session-settled: user-directed — chosen over hold-`v`-while-moving: RSI goal is no held keys.)
- **Latch mechanism is `cliclick` (button down/up and drag-move as CGEvents), not macOS Mouse Keys drag-lock.** Mouse Keys' ⌥×5 toggle is already claimed by another app on this machine and did not activate; cliclick needs no Accessibility toggle beyond a one-time permission grant. Governs R4, R5. (session-settled: user-directed — chosen over Mouse Keys drag-lock and hold-`v`.)
- **Screenshots go to clipboard, never files.** All destinations accept ⌘V of an image. Governs R14–R17. (session-settled: user-directed — chosen over file-based flow.)
- **Select mode is vim-visual shaped, and does not place the caret.** Caret placement stays with mouse-mode click, F7 caret browsing, or normal keyboard navigation. Governs R9–R13. (session-settled: user-directed — chosen over minimal hjkl-only mode and over docs-only.)
- **Fixed-region hotkeys are out.** Mouse mode plus Shottr repeat-area cover new and repeated regions. (session-settled: user-directed.)

### Requirements

**Mouse mode**

- R1. Hyper+M toggles mouse mode on; Hyper+M or Esc while on toggles it off.
- R2. While on, `h`/`j`/`k`/`l` move the pointer left/down/up/right; holding `f` slows movement for precision, holding `g` speeds it up.
- R3. `spacebar` performs a single left click at the pointer.
- R4. `v` latches the left button down at the current pointer position; `b` releases it. Between the two, `h`/`j`/`k`/`l` move the pointer as a drag. The mouse button is never held by the user; `h`/`j`/`k`/`l` may be held for key-repeat exactly as in free movement.
- R5. Latching and dragging must be recognized by the macOS interactive screenshot crosshair (Cmd+Shift+4 / `screencapture -i`) as a region selection.
- R6. `u`/`n` scroll up/down.
- R7. A visible on-screen indicator shows when mouse mode is on and disappears when it is off.
- R8. Keys not listed above behave normally while mouse mode is on.

**Select mode**

- R9. Hyper+X toggles select mode on; Esc or `y` turns it off.
- R10. While on, `h`/`l` extend the selection by one character, `j`/`k` by one line, `w`/`b` by one word, `0`/`$` to line start/end, `g`/`G` to document start/end — all without a held Shift.
- R11. `y` copies the selection to the clipboard and exits select mode.
- R12. Select mode extends from the current caret; it does not move or place the caret on entry.
- R13. A visible on-screen indicator shows when select mode is on.

**Screenshot sublayer (Hyper+P)**

- R14. One key starts interactive region capture to the clipboard, so mouse mode can then steer and drag the crosshair.
- R15. One key captures a whole window to the clipboard with no drag and at most one further keypress.
- R16. One key triggers Shottr "repeat last area" capture to the clipboard.
- R17. One key triggers Shottr OCR (grab text to clipboard).

**Documentation**

- R18. README gains a section listing the mode/sublayer keys and the non-Karabiner enablers: setting macOS screenshots to save to clipboard, Shottr install and its clipboard/OCR settings, `cliclick` install, Accessibility and Screen Recording grants for `karabiner_console_user_server`, F7 caret browsing in Chrome, Shortcat for keyboard clicking, Shift/Option/Command+arrow selection shortcuts, and the note that only the physical Esc key exits a mode. CLAUDE.md gains one line each for `createModes` and `yarn test`.

**Modes and existing config**

- R19. Mouse mode and select mode are mutually exclusive: turning one on turns the other off.
- R20. Existing Hyper sublayers (b/o/w/s/v/c/r) keep working unchanged, including while a mode is on.

### Key Flows

- F1. Region screenshot, no drag
  - **Trigger:** User wants part of the screen in an app.
  - **Steps:** Hyper+P then region key (R14) → crosshair appears → Hyper+M (R1) → hjkl to first corner (R2) → `v` latch (R4) → hjkl to opposite corner → `b` release → capture lands on clipboard → Esc exits mouse mode → ⌘V into target app.
  - **Covered by:** R1, R2, R4, R5, R7, R14

- F2. Window screenshot
  - **Trigger:** User wants a whole window.
  - **Steps:** Focus the window (Hyper+O app key or ⌘Tab) → Hyper+P then window key (R15) → capture on clipboard → ⌘V.
  - **Covered by:** R15

- F3. Copy a paragraph from a web page
  - **Trigger:** User wants part of a page's text.
  - **Steps:** Place caret (F7 caret browsing, or mouse-mode click, or normal navigation) → Hyper+X (R9) → `j`/`w`/`$` etc. to extend (R10) → `y` copies and exits (R11) → ⌘V.
  - **Covered by:** R9–R13

- F4. Grab text from something unselectable
  - **Trigger:** Text is in an image, PDF, or locked UI.
  - **Steps:** Hyper+P then OCR key (R17) → Shottr region → steer/drag with mouse mode as in F1 → recognized text on clipboard.
  - **Covered by:** R14 mechanics, R17

### Acceptance Examples

- AE1. **Covers R4, R5.** Given the Cmd+Shift+4 crosshair is showing and mouse mode is on, when the user taps `v`, moves with `l` and `j`, then taps `b`, then a region screenshot of that rectangle lands on the clipboard and at no point was a mouse button or trackpad held down.
- AE2. **Covers R1, R8.** Given mouse mode is on, when the user presses Esc, then mouse mode turns off, its indicator clears, and pressing `h` afterwards types the letter h.
- AE3. **Covers R19.** Given select mode is on, when the user presses Hyper+M, then select mode turns off and mouse mode turns on.
- AE4. **Covers R10, R11.** Given the caret is at the start of a line in a web page with caret browsing on and select mode is on, when the user presses `$` then `y`, then the line's text is on the clipboard and select mode is off.
- AE5. **Covers R20.** Given mouse mode is on, when the user presses Hyper+O then G, then Google Chrome opens as before.
- AE6. **Covers R20.** Given mouse mode is on, when the user presses Hyper+O then M, then Gmail opens (the `o` sublayer's `m` wins over the mouse-mode toggle key).

### Scope Boundaries

- Fixed-region hotkeys (halves, quadrants) — not needed given mouse mode and Shottr repeat-area.
- File-based screenshot flows, keyboard path from Finder to app — clipboard covers all destinations.
- Voice Control, Hammerspoon or Keyboard Maestro chaining, OCR automation beyond Shottr's own command.
- Terminal text selection — WezTerm and editors already have vim-style selection.
- macOS Mouse Keys drag-lock — rejected, ⌥×5 toggle unavailable on this machine.

#### Deferred to Follow-Up Work

- Migrating the pasted JSON's Right-Option toggle as an alternative entry point — superseded by Hyper toggles.
- Removing the upstream Minecraft rule and mxstbr-specific Raycast commands from `rules.ts` — unrelated cleanup.

### Dependencies / Assumptions

- Karabiner-Elements 16.1.0 installed; `types.ts` already models `mouse_key` and `pointing_button`; `set_notification_message` needs a `types.ts` addition.
- `cliclick` 5.1 installed at `/opt/homebrew/bin/cliclick`. It posts CGEvents and requires Accessibility permission for the process that invokes it; when Karabiner runs it, that process is `karabiner_console_user_server` — a one-time grant in System Settings → Privacy & Security → Accessibility (verified at U3).
- `screencapture` invoked from Karabiner runs under `karabiner_console_user_server` too and needs a Screen Recording grant (System Settings → Privacy & Security → Screen & System Audio Recording); without it captures come back wallpaper-only. One-time grant, verified at U5.
- Shottr 1.9.1 installed; URL scheme `shottr://grab/{area,window,repeat}?then=copy` and `shottr://ocr` (verified against Shottr's docs).
- Chrome caret browsing (F7) is the caret-placement path for web pages.

### Outstanding Questions

**Deferred to Implementation**

- Q1. Confirm cliclick `dd:.` → `dm:` → `du:.` is honored by `screencapture -i` and by apps as a real drag when driven from Karabiner. If not, fallback order: (a) Shottr `grab/area?then=copy` picker if it accepts keyboard nudging, (b) hold-`v` via Karabiner `pointing_button`. Fallback choice returns to the user.
- Q3. Movement step sizes for hjkl and the `f`/`g` multipliers — start from the pasted JSON (mouse_key 1536; slow ×0.25; fast ×2.5) and cliclick steps of roughly 24 / 4 / 96 px; tune by feel.

### Sources / Research

- `rules.ts`, `utils.ts`, `types.ts` — existing Hyper sublayer DSL; `createHyperSubLayers` builds one manipulator per top-level key with hyper + not-in-any-sublayer conditions; sublayer manipulators use `variable_if` gates.
- Pasted "Keyboard Mouse Mode" Karabiner JSON — source for key layout and speeds; toggle key and drag mechanism superseded by Key Decisions.
- Shottr URL schemes: https://shottr.cc/kb/urlschemes (`/grab/*` accept `?then=copy,save,edit,pin,thumbnail`).
- `cliclick -h` (5.1): `dd:x,y` press to start drag, `dm:x,y` continue drag, `du:x,y` release; `.` = current position; `+N`/`-N` = relative.
- macOS 26.5.1; `screencapture -i` interactive, `-c` clipboard, `-W` window mode.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Modes are generated by a new `createModes` helper in `utils.ts`, sibling to `createHyperSubLayers`, not hand-written manipulators in `rules.ts`.** Each mode declares its toggle key, variable name, indicator text, and a key→command map; the helper emits toggle-on/off manipulators (Hyper-gated), the Esc exit, mutual exclusion across all declared modes, and one gated manipulator per key. Mirrors how sublayers already share `allSubLayerVariables` for exclusivity. Governs R1, R9, R19. Cites R1/R9 settled owner (Hyper toggles).
- KTD2. **Mode manipulators match bare keys only (no `optional: any` modifiers), except keys that need Shift (`$`, `G`).** So ⌘C/⌘H/⌘Tab keep working inside a mode (R8, R20); typing shifted letters while a mode is on is not a supported use.
- KTD3. **Mode rules are appended to `rules` after the `createHyperSubLayers(...)` spread.** Karabiner is first-match across all rules and Hyper is a variable, not a physical modifier, so a bare `m` manipulator gated only on `hyper=1` would otherwise capture Hyper+O+M, Hyper+W+M, and — with a mode on — Hyper+V/W hjkl and Hyper+Spacebar. Placing sublayer-gated manipulators first lets `o.m`, `w.m`, `w.h/j/k/l`, `v.h/j/k/l`, and top-level `spacebar` win; plain Hyper+M/X with no sublayer active falls through to the toggle. Governs R20, AE5, AE6. (The screenshot key `p` is an ordinary sublayer, not a mode.)
- KTD4. **Free movement uses Karabiner `mouse_key`; latched drag uses cliclick `dm:` relative moves.** Mixing HID-virtual moves with a CGEvent button-down is the unverified path (Q1); keeping the whole drag in cliclick keeps one event source. `v` runs `cliclick dd:.` and sets `mouse_drag=1`; `b` runs `cliclick du:.` and clears it; hjkl manipulators are duplicated for `mouse_drag` 0/1. Governs R4, R5 (settled owner: cliclick latch).
- KTD5. **`f`/`g` set a `mouse_speed` variable while held (0 normal, 1 slow, 2 fast) via `to` + `to_after_key_up`; hjkl manipulators are generated per speed×drag combination.** One speed knob covers both movement paths, unlike `speed_multiplier` which only affects `mouse_key`. Numbers per Q3. Governs R2. (session-settled: user-approved — chosen over `speed_multiplier` for free movement only.)
- KTD6. **Esc in a mode is consumed (exits the mode only), matching the pasted JSON.** A second Esc reaches the app. Only the physical Esc key exits: the Caps Lock tap emits Escape via `to_if_alone`, an output event that complex modifications never re-process. Governs R1, R9.
- KTD7. **Screenshot commands: region = native `screencapture -ic`; window = `shottr://grab/window?then=copy` (active window, no click); repeat = `shottr://grab/repeat?then=copy`; OCR = `shottr://ocr`.** Native region avoids Shottr's preview window in the F1 loop; Shottr's active-window capture removes even the single click. Governs R14–R17. (session-settled: user-approved — window via Shottr over native camera-cursor click.)
- KTD8. **`select` mode key map (R10):** h/l → ⇧←/⇧→, j/k → ⇧↓/⇧↑, w/b → ⌥⇧→/⌥⇧←, 0/`$` → ⌘⇧←/⌘⇧→, g/`G` → ⌘⇧↑/⌘⇧↓, y → ⌘C then exit. `$` and `G` are `4`/`g` with mandatory Shift.
- KTD9. **Verification is one assertion script over the generated `karabiner.json` (`rules.test.ts`, run with `tsm`), plus a manual checklist per mode.** No test framework — repo has none and the DSL output is a JSON tree easy to assert on. (session-settled: user-approved.)
- KTD10. **Shell commands use absolute paths (`/opt/homebrew/bin/cliclick`, `/usr/sbin/screencapture`).** Karabiner's shell environment has a minimal PATH.

### High-Level Technical Design

Mode state machine (variables `mouse_mode`, `select_mode`, `mouse_drag`, `mouse_speed`):

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Mouse: Hyper+M
    Idle --> Select: Hyper+X
    Mouse --> Idle: Hyper+M / Esc
    Select --> Idle: Esc / y (after ⌘C)
    Mouse --> Select: Hyper+X
    Select --> Mouse: Hyper+M
    state Mouse {
        [*] --> Free
        Free --> Dragging: v (cliclick dd)
        Dragging --> Free: b (cliclick du)
        Free: hjkl → mouse_key · space → click · u/n → wheel
        Dragging: hjkl → cliclick dm
    }
```

`createModes` shape (directional guidance, not implementation specification):

```
createModes(modes: {
  [variableName]: {
    key: KeyCode            // Hyper + key toggles
    indicator: string       // notification text
    onExit?: To[]           // appended to this mode's toggle-off/escape and to every other mode's toggle-on
    keys: { [KeyCode]: LayerCommand & { shift?: true } }
  }
}) → KarabinerRules[]
  per mode:
    - toggle-off: from key, cond hyper=1 & var=1 → set var 0, clear notification, onExit
    - toggle-on : from key, cond hyper=1        → set var 1, set others 0 (+ their onExit), set notification
    - escape    : cond var=1 → set var 0, clear notification, onExit
    - each key  : from key (+mandatory shift when flagged), cond var=1 → command.to
```

Mouse-mode hjkl generation: for each direction × speed (0/1/2) × drag (0/1) emit one manipulator with conditions `[mouse_mode=1, mouse_speed=s, mouse_drag=d]`; `d=0` → `mouse_key` with the speed's magnitude, `d=1` → `shell_command` cliclick `dm:` with the speed's pixel step. Speed keys `f`/`g`: `to` set `mouse_speed`, `to_after_key_up` reset to 0.

### Assumptions

- Karabiner most likely does **not** re-run `shell_command` on key-repeat (`repeat` governs virtual HID key-up timing; a shell command has no HID event for macOS to repeat). Expected: one cliclick step per tap during a latched drag. Verified at U3; drag step sizes (Q3) are sized for tapping.
- `set_notification_message` with empty text clears the indicator (Karabiner-documented behavior).

### Sequencing

U1 → U2 → U3 → U4 → U5 → U6. U3 and U4 are independent of each other after U2; U5 has no technical dependency and lands after U4 only for diff-order readability. All three touch `rules.ts`.

---

## Implementation Units

### U1. Extend Karabiner types for notifications and drag state

**Goal:** `types.ts` models every `to` field the new rules use.
**Requirements:** R7, R13
**Dependencies:** none
**Files:** `types.ts`
**Approach:**
1. Add `set_notification_message?: { id: string; text: string }` to `To`.
**Patterns to follow:** existing `set_variable` and `mouse_key` entries in `To`.
**Test scenarios:** Test expectation: none -- type-only change; `yarn build` compiling is the proof.
**Verification:** `yarn build` succeeds; no other file changes needed to compile.

### U2. `createModes` DSL helper and JSON assertion script

**Goal:** A reusable helper that turns a mode declaration into Karabiner rules with Hyper toggle, Esc exit, mutual exclusion, indicator, and gated per-key manipulators; plus the assertion script that proves generated JSON shape.
**Requirements:** R1, R7, R8, R9, R13, R19, R20 (KTD1, KTD2, KTD3, KTD6, KTD9)
**Dependencies:** U1
**Files:** `utils.ts`, `rules.test.ts` (new), `package.json` (add `test` script)
**Approach:**
1. Add `createModes` per the HTD sketch; collect all mode variable names first so toggle-on can zero the others (same trick as `allSubLayerVariables`).
2. Per-key entries accept the existing `LayerCommand` shape plus an optional `shift` flag that becomes `from.modifiers.mandatory: ["shift"]`.
3. Escape manipulator per mode; a mode's own toggle key also turns it off (toggle-off manipulator listed before toggle-on). Optional `onExit` events are appended to toggle-off, escape, and every other mode's toggle-on (KTD3/HTD).
3b. In `rules.ts`, spread the `createModes(...)` result after `createHyperSubLayers(...)` (KTD3).
4. `rules.test.ts`: import nothing from rules — run after `yarn build`, read `karabiner.json`, assert with `node:assert`.
**Patterns to follow:** `createHyperSubLayer` / `createHyperSubLayers` in `utils.ts` (variable gating, `as const` types, description strings).
**Test scenarios:**
- Happy path: a mode declared with key `m`, var `mouse_mode`, one command on `h` yields exactly: toggle-off (conditions hyper=1, mouse_mode=1), toggle-on (hyper=1), escape (mouse_mode=1), and an `h` manipulator gated on mouse_mode=1.
- Mutual exclusion: with two modes declared, each toggle-on `to` sets the other mode's variable to 0 (AE3).
- Shift flag: a key entry with `shift: true` produces `from.modifiers.mandatory` containing `shift`; entries without it have no `modifiers` on `from`.
- Precedence (R20, AE5, AE6): in generated `karabiner.json` flattened to manipulator order, the index of every sublayer/top-level Hyper manipulator whose `from.key_code` is a mode key (m, x, h, j, k, l, v, b, u, n, f, g, spacebar, escape) is lower than the index of any mode manipulator for that key.
- Sublayers unchanged: rule descriptions and per-rule manipulator counts for the existing b/o/w/s/v/c/r sublayers match a pre-change snapshot (compare descriptions and counts, not full JSON — adding the `p` sublayer legitimately adds a `hyper_sublayer_p=0` condition to every existing toggle).
- onExit: a mode declared with `onExit` events has those events in its toggle-off and escape `to`, and in the other mode's toggle-on `to`.
- Edge: mode with zero keys still emits toggle-on/off + escape (no crash on empty map).
- Escape consumption: escape manipulator `to` contains only `set_variable`/`set_notification_message` events, no `key_code` (KTD6).
**Verification:** `yarn build && yarn test` passes; `karabiner.json` diff outside the new mode rules is empty.

### U3. Mouse mode in `rules.ts`

**Goal:** Hyper+M mouse mode with hjkl movement, latched drag via cliclick, click, scroll, speed keys, indicator.
**Requirements:** R1–R8, F1, AE1, AE2 (KTD4, KTD5, KTD10)
**Dependencies:** U2
**Files:** `rules.ts`, `rules.test.ts`
**Approach:**
1. Declare the `mouse_mode` mode with `createModes`; toggle key `m`, indicator per pasted JSON wording.
2. Generate hjkl entries for speed×drag combinations (helper loop or small local function in `rules.ts`); free path `mouse_key` x/y ±1536 scaled per speed; drag path `shell_command` `/opt/homebrew/bin/cliclick dm:±step,+0` etc.
3. `v`: `to` = shell `cliclick dd:.` + `set_variable mouse_drag 1` + indicator text "drag"; `b`: shell `cliclick du:.` + `mouse_drag 0` + indicator back to normal. Both gated on `mouse_mode=1`; `v` additionally on `mouse_drag=0`, `b` on `mouse_drag=1`.
4. `spacebar` → `pointing_button: button1`; `u`/`n` → `mouse_key.vertical_wheel` ∓32; `f`/`g` → `mouse_speed` set/reset (KTD5).
5. Pass `onExit: [shell cliclick du:., set_variable mouse_drag 0]` so toggle-off, Esc, and Hyper+X all release a latched drag (a stray mouse-up with no button down is harmless).
**Execution note:** Smoke-first — after `yarn build`, reload Karabiner and walk F1 with the real Cmd+Shift+4 crosshair before tuning numbers. Q1 verification lives here; if drag is not honored, stop and report per Goal Capsule stop conditions.
**Patterns to follow:** `rectangle()` / `open()` helpers for `shell_command` `LayerCommand`s; existing `v` sublayer for hjkl layout.
**Test scenarios:**
- Generated JSON: `h`/`j`/`k`/`l` each have 6 manipulators (3 speeds × drag 0/1) gated on `mouse_mode=1`; drag=1 variants use `shell_command` containing `cliclick dm:`, drag=0 variants use `mouse_key`.
- `v` manipulator has condition `mouse_drag=0` and `to` containing `cliclick dd:.` and `set_variable mouse_drag=1`; `b` mirrors with `du:.` and `mouse_drag=0`.
- `spacebar` → `pointing_button button1`; `u`/`n` → `vertical_wheel` negative/positive.
- `f`/`g` have `to_after_key_up` resetting `mouse_speed` to 0.
- Manual (Covers AE1): with crosshair up, Hyper+M, move, `v`, move, `b` → clipboard holds region screenshot; no key held.
- Manual (Covers AE2): Esc exits; `h` types afterwards; indicator gone.
- Manual edge: press Esc while `mouse_drag=1` → button released (no stuck drag).
- Manual edge: latch `v`, press Hyper+X → button released, select mode on.
- Manual smoke (Assumptions): hold `l` during a latched drag — record whether cliclick steps repeat; expected no; size Q3 drag steps accordingly.
- Manual (Covers AE6): mouse mode on, Hyper+O then M → Gmail opens.
- Manual failure path: revoke Accessibility for `karabiner_console_user_server` → `v` does nothing and mode still exits cleanly (documents the permission requirement, R18).
**Verification:** `yarn test` passes; F1 completes end-to-end on the live machine with only key taps.

### U4. Select mode in `rules.ts`

**Goal:** Hyper+X vim-visual selection mode.
**Requirements:** R9–R13, F3, AE3, AE4 (KTD8)
**Dependencies:** U2
**Files:** `rules.ts`, `rules.test.ts`
**Approach:**
1. Declare `select_mode` with toggle key `x`, indicator "SELECT — hjkl/w/b/0/$/g/G extend, y copy, Esc".
2. Key map per KTD8; `$` and `G` via `shift: true`.
3. `y`: `to` = ⌘C, then set `select_mode 0`, clear indicator.
**Patterns to follow:** existing `v` sublayer arrow mappings (`key_code` + `modifiers` in `to`).
**Test scenarios:**
- Generated JSON: `h`→`left_arrow` with `left_shift`; `w`→`right_arrow` with `left_option`+`left_shift`; `0`→`left_arrow` with `left_command`+`left_shift`; `4`+mandatory shift→`right_arrow` with `left_command`+`left_shift`; `g`→`up_arrow` ⌘⇧; `g`+shift→`down_arrow` ⌘⇧.
- `y` `to` contains `c` with `left_command` followed by `set_variable select_mode 0`.
- Manual (Covers AE4): Chrome, F7 on, caret at line start, Hyper+X, `$`, `y` → line text on clipboard, indicator gone.
- Manual (Covers AE3): select mode on, Hyper+M → mouse indicator shown, select indicator gone.
- Manual edge: Hyper+X in an editor with existing selection → keys extend from the current selection end (macOS default), no caret jump (R12).
**Verification:** `yarn test` passes; F3 completes on a web page and in Slack.

### U5. Hyper+P screenshot sublayer

**Goal:** Region/window/repeat/OCR commands one chord away.
**Requirements:** R14–R17, F2, F4 (KTD7, KTD10)
**Dependencies:** none (parallel-safe), but land after U4 for diff order
**Files:** `rules.ts`, `rules.test.ts`
**Approach:**
1. Add a `p` sublayer to `createHyperSubLayers`: `a` → shell `/usr/sbin/screencapture -ic`; `w` → `open("shottr://grab/window?then=copy")`; `r` → `open("shottr://grab/repeat?then=copy")`; `t` → `open("shottr://ocr")`.
2. Wrap the URL calls with the existing `open()` helper (quote the URL so `?` and `=` survive the shell).
**Patterns to follow:** `r` (Raycast) sublayer — `open()` with URL schemes.
**Test scenarios:**
- Generated JSON: sublayer `p` exists with keys a/w/r/t; `a`'s `shell_command` contains `screencapture -ic`; `w`/`r` contain `then=copy`; `t` contains `shottr://ocr`.
- Manual: Hyper+P W with Chrome focused → clipboard holds Chrome window image; Hyper+P R after any Shottr area shot → same area re-captured to clipboard; Hyper+P T → Shottr OCR picker appears; Hyper+P A → native crosshair (feeds F1).
- Manual edge: Shottr not running → `open` launches it and the command still fires.
- Manual failure path: with Screen Recording revoked for `karabiner_console_user_server`, Hyper+P A yields a wallpaper-only image (documents the grant, R18).
**Verification:** `yarn test` passes; all four keys work with Shottr's "afterGrabShow" preview not blocking the clipboard result.

### U6. Docs: README section and CLAUDE.md note

**Goal:** Setup and key reference the user (and future agents) can follow cold.
**Requirements:** R18
**Dependencies:** U3, U4, U5 (final key names)
**Files:** `README.md`, `CLAUDE.md`
**Approach:**
1. README: new "Keyboard modes (RSI)" section — key tables for mouse mode, select mode, Hyper+P; setup steps: `brew install cliclick`; grant Accessibility and Screen Recording to `karabiner_console_user_server`; Shottr → Preferences → hotkeys/clipboard; Cmd+Shift+5 → Options → Save to Clipboard; Chrome F7 caret browsing; Shortcat for keyboard clicking; native selection shortcuts (⇧/⌥⇧/⌘⇧ + arrows); note that only physical Esc exits a mode (Caps Lock tap does not).
2. CLAUDE.md: one line each for `createModes` and `yarn test`.
**Test scenarios:** Test expectation: none -- documentation.
**Verification:** A fresh reader can enable and use all three features from README alone; keys in README match `rules.ts`.

---

## Verification Contract

- `yarn build` — regenerates `karabiner.json` without TypeScript errors (every unit).
- `yarn test` — `tsm rules.test.ts` assertions over `karabiner.json` (U2–U5). Add the `test` script in U2.
- Karabiner load — after `launchctl kickstart -k gui/$(id -u)/org.pqrs.karabiner.karabiner_console_user_server` (or copying `karabiner.json` to `~/.config/karabiner/` — that dir is not a symlink on this machine, see CLAUDE.md), Karabiner-EventViewer shows no rule errors and the mode indicators appear.
- Manual flows F1–F4 walked once each on the live machine; AE1–AE5 satisfied.
- Q1 gate: F1 (native crosshair) and F4 (Shottr OCR picker) both accept cliclick-driven drag before U3 is called done.

---

## Definition of Done

- All six units landed; `yarn build && yarn test` green.
- `karabiner.json` regenerated and committed alongside `rules.ts`, `utils.ts`, `types.ts`, `rules.test.ts`, `package.json`, `README.md`, `CLAUDE.md`.
- F1–F4 verified by hand; AE1–AE5 hold; no stuck-drag state after Esc.
- README setup section sufficient for a cold reinstall (cliclick, Accessibility + Screen Recording grants, Shottr, clipboard default, F7).
- No abandoned experiments left in `rules.ts` (e.g., Mouse Keys or Right-Option variants); Q3 tuning values recorded in code comments where non-obvious.
- Docs under `docs/plans/` retained and committed.

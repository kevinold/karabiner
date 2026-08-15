# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Personal Karabiner-Elements config (fork of mxstbr/karabiner) written as a TypeScript DSL. `rules.ts` is the source of truth; `karabiner.json` is **generated** — never hand-edit it, always regenerate.

## Commands

```
yarn install        # one-time
npm run build       # tsm rules.ts -> writes karabiner.json
npm run watch       # nodemon: rebuild on any .ts change
npm test            # build, then tsm rules.test.ts (asserts on generated karabiner.json)
```

`yarn` is not installed on this machine; use `npm run`. No lint. Prettier config exists (`.prettierrc`), run `npx prettier --write '*.ts'` if formatting.

Deploy: README expects `~/.config/karabiner` to be a symlink to this repo. On this machine it is a plain directory — deploy with `cp karabiner.json ~/.config/karabiner/karabiner.json`; Karabiner reloads on file change (the README's `launchctl kickstart` service name doesn't exist on Karabiner 16).

## Architecture

- `types.ts` — hand-written TS types mirroring Karabiner's JSON schema (`Manipulator`, `To`, `KeyCode`, conditions). Only edit if a Karabiner feature is missing from the types.
- `utils.ts` — the DSL:
  - `createHyperSubLayers({...})` builds all sublayers at once. Must be a single call: every sublayer's toggle manipulator gets `variable_if == 0` conditions for *all other* sublayer variables (`hyper_sublayer_<key>`), so only one sublayer can be active at a time. Adding a sublayer anywhere else breaks this exclusivity.
  - Top-level entry that has a `to` field = direct Hyper+key command; entry that's an object of keys = sublayer (Hyper+key, then second key).
  - Helpers returning `LayerCommand`: `app(name)` (opens `name.app`), `open(...urls)` (`open <arg>`), `rectangle(action)` (Rectangle.app URL scheme), `shell` tagged template (one shell command per line).
  - `createModes({...})` builds latched modes (Hyper+key toggles a variable, Esc exits, modes are mutually exclusive, `onExit` runs on every exit path). Mode rules must be spread *after* `createHyperSubLayers` in `rules` — Karabiner is first-match, so sublayer manipulators must precede bare mode keys (`rules.test.ts` asserts this).
- `rules.ts` — the actual config:
  1. Hyper key rule: Caps Lock sets variable `hyper=1` while held (Escape if tapped). Also disables Cmd+Tab and Cmd+` to force Hyper usage.
  2. `createHyperSubLayers` with sublayers: `b` browse URLs, `o` open apps, `w` window (Rectangle), `s` system, `v` move (vim hjkl arrows), `c` music, `p` screenshots (Shottr URL scheme), `r` Raycast. Left-hand letters chosen deliberately so hjkl stay on right hand.
  2b. `createModes`: `mouse_mode` (Hyper+M; hjkl `mouse_key`, latched drag via `/opt/homebrew/bin/cliclick dd/dm/du`, needs Accessibility + Screen Recording for `karabiner_console_user_server`) and `select_mode` (Hyper+X; ⇧/⌥⇧/⌘⇧+arrow chords). See README "Keyboard modes".
  3. Trailing app-specific rules (Minecraft one is upstream leftover with mxstbr's path).
  4. `fs.writeFileSync("karabiner.json", ...)` — single "Default" profile.

Adding a shortcut = add one line inside the right sublayer object in `rules.ts`, then `npm run build`.

`automatic_backups/` and `node_modules/` are gitignored; `assets/complex_modifications/` is Karabiner's own imported-rules dir.

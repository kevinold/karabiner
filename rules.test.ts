// Run: npm test  (builds karabiner.json first, then asserts on it and on the DSL)
import assert from "assert";
import fs from "fs";
import { createModes } from "./utils";

// ---------- createModes (U2) ----------
const modes = createModes({
  mouse_mode: {
    key: "m",
    indicator: "MOUSE",
    onExit: [{ shell_command: "release" }],
    keys: {
      h: { to: [{ mouse_key: { x: -1 } }] },
      4: { shift: true, to: [{ key_code: "right_arrow" }] },
    },
  },
  select_mode: { key: "x", indicator: "SELECT", keys: {} },
});
const [mouse, select] = modes;
const mm = mouse.manipulators!;
const cond = (m: any, name: string) =>
  m.conditions.find((c: any) => c.name === name)?.value;
const sets = (m: any, name: string) =>
  m.to.find((t: any) => t.set_variable?.name === name)?.set_variable.value;

// toggle-off before toggle-on, both on key m gated on hyper
assert.equal(mm[0].from.key_code, "m");
assert.equal(cond(mm[0], "hyper"), 1);
assert.equal(cond(mm[0], "mouse_mode"), 1);
assert.equal(sets(mm[0], "mouse_mode"), 0);
assert.equal(mm[1].from.key_code, "m");
assert.equal(cond(mm[1], "hyper"), 1);
assert.equal(cond(mm[1], "mouse_mode"), undefined);
assert.equal(sets(mm[1], "mouse_mode"), 1);
// mutual exclusion: toggle-on zeroes the other mode
assert.equal(sets(mm[1], "select_mode"), 0);
assert.equal(sets(select.manipulators![1], "mouse_mode"), 0);
// escape consumes only (no key_code), gated on mode var
const esc = mm.find((m: any) => m.from.key_code === "escape")!;
assert.equal(cond(esc, "mouse_mode"), 1);
assert.ok(esc.to!.every((t: any) => !t.key_code));
// onExit appears in toggle-off, escape, and the other mode's toggle-on
const hasExit = (m: any) =>
  m.to.some((t: any) => t.shell_command === "release");
assert.ok(hasExit(mm[0]) && hasExit(esc) && hasExit(select.manipulators![1]));
assert.ok(!hasExit(mm[1]));
// per-key: bare key has no from.modifiers; shift flag -> mandatory shift
const h = mm.find((m: any) => m.from.key_code === "h")!;
assert.equal(cond(h, "mouse_mode"), 1);
assert.equal(h.from.modifiers, undefined);
const dollar = mm.find((m: any) => m.from.key_code === "4")!;
assert.deepEqual(dollar.from.modifiers, { mandatory: ["shift"] });
// empty mode still has toggle-off/on + escape
assert.equal(select.manipulators!.length, 3);

// ---------- generated karabiner.json ----------
const json = JSON.parse(fs.readFileSync("karabiner.json", "utf8"));
const rules: any[] = json.profiles[0].complex_modifications.rules;
const flat: any[] = rules.flatMap((r) =>
  r.manipulators.map((m: any) => ({
    ...m,
    _mode: /^Mode "/.test(r.description),
  }))
);
const byDesc = (d: string) => rules.find((r) => r.description === d);

// existing sublayers unchanged (descriptions + manipulator counts snapshot)
const snapshot: [string, number][] = [
  ["Hyper Key (⌃⌥⇧⌘)", 3],
  ["Hyper Key + spacebar", 1],
  ['Hyper Key sublayer "b"', 6],
  ['Hyper Key sublayer "o"', 16],
  ['Hyper Key sublayer "w"', 14],
  ['Hyper Key sublayer "s"', 13],
  ['Hyper Key sublayer "v"', 10],
  ['Hyper Key sublayer "c"', 4],
  ['Hyper Key sublayer "r"', 11],
];
for (const [d, n] of snapshot)
  assert.equal(byDesc(d)?.manipulators.length, n, d);

// precedence (R20/AE5/AE6): every hyper/sublayer manipulator on a mode key
// appears before any mode manipulator for that key
const isMode = (m: any) => m._mode;
const modeKeys = new Set(flat.filter(isMode).map((m) => m.from.key_code));
for (const key of modeKeys) {
  const idx = flat
    .map((m, i) => [m, i] as const)
    .filter(([m]) => m.from.key_code === key);
  const lastHyper = Math.max(
    ...idx.filter(([m]) => !isMode(m)).map(([, i]) => i),
    -1
  );
  const firstMode = Math.min(
    ...idx.filter(([m]) => isMode(m)).map(([, i]) => i)
  );
  assert.ok(lastHyper < firstMode, `precedence for key ${key}`);
}
assert.ok(modeKeys.size > 0, "modes present in karabiner.json");

// ---------- mouse mode (U3) ----------
const mouseRule = byDesc('Mode "mouse_mode" (Hyper + m)');
assert.ok(mouseRule, "mouse mode rule present");
const mk = (k: string) =>
  mouseRule.manipulators.filter((m: any) => m.from.key_code === k);
// hjkl: 3 drag variants (slow / fast / normal, cliclick loop with key-up stop) then 1 free mouse_key
const DIR_EXPECT: Record<string, [number, number]> = {
  h: [-1, 0],
  j: [0, 1],
  k: [0, -1],
  l: [1, 0],
};
for (const [k, [dx, dy]] of Object.entries(DIR_EXPECT)) {
  const ms = mk(k);
  assert.equal(ms.length, 4, `${k} has 3 drag + 1 free manipulators`);
  const drags = ms.filter((m: any) => cond(m, "mouse_drag") === 1);
  const free = ms.filter((m: any) => cond(m, "mouse_drag") === 0);
  assert.equal(drags.length, 3);
  assert.equal(free.length, 1);
  assert.ok(ms.indexOf(free[0]) === ms.length - 1, `${k} free variant last`);
  for (const d of drags) {
    const cmd: string = d.to[0].shell_command;
    const m = /cliclick dm:([+-]\d+),([+-]\d+)/.exec(cmd)!;
    assert.ok(m, `${k} drag uses cliclick dm`);
    assert.equal(Math.sign(Number(m[1])), dx, `${k} drag x sign`);
    assert.equal(Math.sign(Number(m[2])), dy, `${k} drag y sign`);
    assert.ok(
      d.to_after_key_up[0].shell_command.startsWith("rm -f"),
      `${k} key-up stops loop`
    );
  }
  // slow variant precedes fast precedes normal (first-match on the speed vars)
  assert.equal(cond(drags[0], "mouse_slow"), 1);
  assert.equal(cond(drags[1], "mouse_fast"), 1);
  assert.equal(cond(drags[2], "mouse_fast"), 0);
  const mkey = free[0].to[0].mouse_key;
  assert.equal(Math.sign(mkey.x ?? 0), dx, `${k} x sign`);
  assert.equal(Math.sign(mkey.y ?? 0), dy, `${k} y sign`);
}
// v latches, b releases (plain and capture variants)
const [v] = mk("v");
assert.equal(cond(v, "mouse_drag"), 0);
assert.ok(
  v.to.some((t: any) => /cliclick dd:\./.test(t.shell_command)) &&
    sets(v, "mouse_drag") === 1
);
const bPlain = mk("b").find((m: any) => cond(m, "mouse_capture") === undefined);
const bCapture = mk("b").find((m: any) => cond(m, "mouse_capture") === 1);
for (const b of [bPlain, bCapture]) {
  assert.equal(cond(b, "mouse_drag"), 1);
  assert.ok(
    b.to.some((t: any) => /cliclick du:\./.test(t.shell_command)) &&
      sets(b, "mouse_drag") === 0
  );
}
assert.equal(
  sets(bPlain, "mouse_mode"),
  undefined,
  "plain release keeps mouse mode"
);
assert.ok(
  bPlain.to.some((t: any) =>
    t.set_notification_message?.text?.startsWith("MOUSE")
  )
);
assert.equal(
  sets(bCapture, "mouse_mode"),
  0,
  "capture release exits mouse mode"
);
assert.equal(sets(bCapture, "mouse_capture"), 0);
// capture variant must precede plain variant (first-match)
assert.ok(mk("b").indexOf(bCapture) < mk("b").indexOf(bPlain));
// speed keys: held mouse_key multipliers + independent slow/fast vars reset on key-up
assert.ok(
  mk("f")[0].to[0].mouse_key.speed_multiplier < 1 &&
    sets(mk("f")[0], "mouse_slow") === 1
);
assert.ok(
  mk("g")[0].to[0].mouse_key.speed_multiplier > 1 &&
    sets(mk("g")[0], "mouse_fast") === 1
);
assert.equal(mk("f")[0].to_after_key_up[0].set_variable.value, 0);
assert.equal(mk("g")[0].to_after_key_up[0].set_variable.value, 0);
assert.equal(mk("spacebar")[0].to[0].pointing_button, "button1");
assert.ok(
  mk("u")[0].to[0].mouse_key.vertical_wheel < 0 &&
    mk("n")[0].to[0].mouse_key.vertical_wheel > 0
);
// exits release the drag
for (const m of mouseRule.manipulators.filter((m: any) =>
  /off|exit/.test(m.description ?? "")
))
  assert.ok(
    m.to.some((t: any) => /cliclick du:\./.test(t.shell_command)),
    "exit releases drag"
  );
// capture-flow Esc forwards escape and exits; generic Esc (after it) consumes only
const escs = mk("escape");
const escCapture = escs.find((m: any) => cond(m, "mouse_capture") === 1);
const escGeneric = escs.find(
  (m: any) => cond(m, "mouse_capture") === undefined
);
assert.ok(
  escCapture.to.some((t: any) => t.key_code === "escape") &&
    sets(escCapture, "mouse_mode") === 0
);
assert.ok(escGeneric.to.every((t: any) => !t.key_code));
assert.ok(
  escs.indexOf(escCapture) < escs.indexOf(escGeneric),
  "capture Esc precedes generic Esc"
);
// select mode's toggle-on carries mouse mode's real onExit (drag release)
const selOn = byDesc('Mode "select_mode" (Hyper + x)').manipulators.find(
  (m: any) => m.description === "select_mode on"
);
assert.ok(selOn.to.some((t: any) => /cliclick du:\./.test(t.shell_command)));

// ---------- select mode (U4) ----------
const selRule = byDesc('Mode "select_mode" (Hyper + x)');
assert.ok(selRule, "select mode rule present");
const sk = (k: string, shift = false) =>
  selRule.manipulators.find(
    (m: any) =>
      m.from.key_code === k &&
      !!m.from.modifiers?.mandatory?.includes("shift") === shift
  );
const expectSel = (
  k: string,
  shift: boolean,
  key: string,
  ...mods: string[]
) => {
  const t = sk(k, shift).to[0];
  assert.equal(t.key_code, key, `${k} -> ${key}`);
  assert.deepEqual(
    [...t.modifiers].sort(),
    [...mods, "left_shift"].sort(),
    `${k} mods`
  );
};
expectSel("h", false, "left_arrow");
expectSel("l", false, "right_arrow");
expectSel("j", false, "down_arrow");
expectSel("k", false, "up_arrow");
expectSel("w", false, "right_arrow", "left_option");
expectSel("b", false, "left_arrow", "left_option");
expectSel("0", false, "left_arrow", "left_command");
expectSel("4", true, "right_arrow", "left_command");
expectSel("g", false, "up_arrow", "left_command");
expectSel("g", true, "down_arrow", "left_command");
const y = sk("y", false);
assert.equal(y.to[0].key_code, "c");
assert.deepEqual(y.to[0].modifiers, ["left_command"]);
assert.equal(sets(y, "select_mode"), 0);

// ---------- screenshot sublayer (U5) ----------
const pRule = byDesc('Hyper Key sublayer "p"');
assert.ok(pRule, "p sublayer present");
const pk = (k: string) =>
  pRule.manipulators.find((m: any) => m.from.key_code === k);
assert.match(pk("a").to[0].shell_command, /shottr:\/\/grab\/area\?then=copy/);
assert.equal(sets(pk("a"), "mouse_capture"), 1);
assert.equal(sets(pk("a"), "mouse_mode"), 1);
assert.match(pk("w").to[0].shell_command, /shottr:\/\/grab\/window\?then=copy/);
assert.match(pk("r").to[0].shell_command, /shottr:\/\/grab\/repeat\?then=copy/);
assert.match(pk("t").to[0].shell_command, /shottr:\/\/ocr/);
assert.equal(sets(pk("t"), "mouse_mode"), 1);

console.log("rules.test.ts: ok");

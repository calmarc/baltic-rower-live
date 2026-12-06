// Tests for the pure mode logic in index.html (block "modes-core").
// Run: node --test tests/
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const m = html.match(/\/\* ---- modes-core[^\n]*\n([\s\S]*?)\/\* ---- \/modes-core/);
assert.ok(m, "modes-core block not found in index.html");
const Modes = vm.runInNewContext(m[1] + "\nModes;", {});

const EMPTY = { goal: 0, iv: "off", tg: 0, spm: 0 };
// plain-JSON comparison: objects from the vm context have another prototype than the test's
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
const TABATA = { work: 20, rest: 10, rounds: 8 };

test("choosing a main mode turns the other main modes off", () => {
  const picks = [["goal", 500], ["iv", "tabata"], ["tg", 20]];
  for (const [kind, value] of picks){
    const full = { goal: 1000, iv: "tabata", tg: 10, spm: 22 };
    const next = Modes.selectMode(full, kind, value);
    for (const k of ["goal", "iv", "tg"]){
      if (k === kind) assert.notEqual(next[k], EMPTY[k], `${kind} should be on`);
      else assert.equal(next[k], EMPTY[k], `${k} should be off after picking ${kind}`);
    }
    assert.equal(next.spm, 22, "stroke-rate target is an add-on and stays on");
  }
});

test("stroke-rate target is an add-on: it can be combined with every main mode", () => {
  let state = Modes.selectMode(EMPTY, "spm", 24);
  state = Modes.selectMode(state, "tg", 10);
  assert.equal(state.spm, 24);
  assert.equal(state.tg, 10);
  state = Modes.selectMode(state, "goal", 500);
  assert.equal(state.spm, 24, "picking a distance goal keeps the stroke-rate target");
  state = Modes.selectMode(state, "spm", 0);
  assert.equal(state.goal, 500, "switching the stroke-rate target off keeps the main mode");
});

test("picking off clears only that mode", () => {
  const state = { goal: 0, iv: "tabata", tg: 20, spm: 0 };
  same(Modes.selectMode(state, "iv", "off"), { goal: 0, iv: "off", tg: 20, spm: 0 });
  same(Modes.selectMode(state, "tg", 0), { goal: 0, iv: "tabata", tg: 0, spm: 0 });
  same(Modes.selectMode(state, "goal", 0), state);
});

test("at most one main mode is on after any sequence of picks", () => {
  const options = [
    ["goal", 0], ["goal", 500], ["iv", "off"], ["iv", "tabata"],
    ["tg", 0], ["tg", 10], ["spm", 0], ["spm", 24],
  ];
  // all sequences of length 3 (8^3 = 512)
  for (const a of options) for (const b of options) for (const c of options){
    let state = { ...EMPTY };
    for (const [kind, value] of [a, b, c]){
      state = Modes.selectMode(state, kind, value);
      const on = ["goal", "iv", "tg"].filter(k => Modes.isOn(k, state[k]));
      assert.ok(on.length <= 1, `more than one mode on: ${JSON.stringify(state)}`);
    }
  }
});

test("interval plan: lead-in, work/rest, last rest skipped", () => {
  const plan = Modes.ivPlan(TABATA, 10);
  assert.equal(plan[0].type, "prep");
  assert.equal(plan[0].dur, 10);
  assert.equal(plan.filter(p => p.type === "work").length, 8);
  assert.equal(plan.filter(p => p.type === "rest").length, 7, "last round has no rest");
  assert.equal(plan[plan.length - 1].type, "work");
  assert.equal(plan[plan.length - 1].round, 8);
});

test("interval plan: warm-up and cool-down are in minutes", () => {
  const plan = Modes.ivPlan({ work: 60, rest: 60, rounds: 2, warm: 2, cool: 1 }, 0);
  assert.equal(plan[0].type, "warm");
  assert.equal(plan[0].dur, 120);
  assert.equal(plan[plan.length - 1].type, "cool");
  assert.equal(plan[plan.length - 1].dur, 60);
});

test("interval plan: one round has no rest", () => {
  const plan = Modes.ivPlan({ work: 30, rest: 30, rounds: 1 }, 10);
  same(plan.map(p => p.type), ["prep", "work"]);
});

test("interval state: null before the first stroke, then counts down", () => {
  const c = TABATA;
  assert.equal(Modes.ivState(c, 0, 5000, 10), null, "no start time yet");
  const start = 1000000;
  const during = Modes.ivState(c, start, start + 4000, 10);
  assert.equal(during.type, "prep");
  assert.equal(during.left, 6, "6 s left of the 10 s lead-in after 4 s");
  const work = Modes.ivState(c, start, start + 10000, 10);
  assert.equal(work.type, "work");
  assert.equal(work.round, 1);
  assert.equal(work.left, 20);
});

test("interval state: done after the last phase", () => {
  const start = 1000;   // 0 means "not started", so use a real timestamp
  const total = (10 + 8 * 20 + 7 * 10) * 1000;
  assert.equal(Modes.ivState(TABATA, start, start + total + 1, 10).done, true);
  assert.equal(Modes.ivState(TABATA, start, start + total - 1, 10).done, false);
});

test("target split: short inputs are read as minutes and seconds", () => {
  const P = Modes.parsePace;
  assert.equal(P("2"), 120, "2 means 2:00");
  assert.equal(P("2:05"), 125);
  assert.equal(P("2,05"), 125);
  assert.equal(P("205"), 125, "three digits: m ss");
  assert.equal(P("1:30"), 90);
  assert.equal(P("130"), 90);
  assert.equal(P("90"), 90, "two digits: seconds");
  assert.equal(P(""), 0, "empty means off");
  assert.equal(P("abc"), 0);
  assert.equal(P("20"), 0, "20 s is out of range");
  assert.equal(P("16:00"), 0, "above 15:00 is out of range");
  assert.equal(P("2:75"), 0, "seconds above 59 are invalid");
});

test("ghost is a fourth main mode: picking it turns the others off and back", () => {
  const full = { goal: 1000, iv: "tabata", tg: 10, spm: 22, ghost: "" };
  const KEY = "d500:1700000000000:120:241.5";
  const g = Modes.selectMode(full, "ghost", KEY);
  assert.equal(g.ghost, KEY, "chosen effort is kept");
  assert.equal(g.goal, 0);
  assert.equal(g.iv, "off");
  assert.equal(g.tg, 0);
  assert.equal(g.spm, 22, "stroke-rate target stays on as an add-on");
  const back = Modes.selectMode(g, "goal", 500);
  assert.equal(back.ghost, "", "picking a distance goal turns the ghost off");
  assert.equal(Modes.selectMode(g, "ghost", "").ghost, "", "ghost off clears only the ghost");
});

test("at most one main mode, ghost included, after any sequence of picks", () => {
  const options = [["goal", 500], ["iv", "tabata"], ["tg", 10], ["ghost", "d500:1:2:3"], ["ghost", ""]];
  for (const a of options) for (const b of options) for (const c of options){
    let state = { goal: 0, iv: "off", tg: 0, spm: 0, ghost: "" };
    for (const [kind, value] of [a, b, c]){
      state = Modes.selectMode(state, kind, value);
      const on = ["goal", "iv", "tg", "ghost"].filter(k => Modes.isOn(k, state[k]));
      assert.ok(on.length <= 1, `more than one main mode on: ${JSON.stringify(state)}`);
    }
  }
});

test("ghost distance: linear between the stored points, 0 at the start, last value at the end", () => {
  // [t, split, watts, hr, dist, spm], every 2 s
  const pts = [[2, 120, 0, 0, 4, 20], [4, 120, 0, 0, 10, 20], [6, 120, 0, 0, 20, 20]];
  assert.equal(Modes.ghostAt(pts, 0), 0);
  assert.equal(Modes.ghostAt(pts, 1), 2, "halfway from (0,0) to (2,4)");
  assert.equal(Modes.ghostAt(pts, 2), 4);
  assert.equal(Modes.ghostAt(pts, 3), 7, "between (2,4) and (4,10)");
  assert.equal(Modes.ghostAt(pts, 6), 20);
  assert.equal(Modes.ghostAt(pts, 60), 20, "after the ghost ride ended it stays at its last distance");
  assert.equal(Modes.ghostAt([], 10), 0, "no data means 0 m");
});

// ride with 1 m/s, a 5 m/s sprint from 100 s to 120 s, then 1 m/s again
const sprintRide = () => {
  const pts = [];
  for (let t = 2; t <= 200; t += 2){
    const d = t <= 100 ? t : t <= 120 ? 100 + 5 * (t - 100) : 200 + (t - 120);
    pts.push([t, 0, 0, 0, d, 0]);
  }
  return pts;
};

test("best distance effort: the fastest stretch, and nothing if the ride did not get that far", () => {
  const pts = sprintRide();
  const e = Modes.bestDistEffort(pts, 100);
  assert.ok(Math.abs(e.time - 20) < 1e-9, "the sprint covers 100 m in 20 s, got " + e.time);
  assert.equal(e.t0, 100);
  assert.equal(Modes.bestDistEffort(pts, 1000), null, "1000 m was not covered");
  assert.equal(Modes.bestDistEffort([], 100), null);
});

test("best time effort: the most metres in the time, and nothing if the ride was shorter", () => {
  const pts = sprintRide();
  const e = Modes.bestTimeEffort(pts, 20);
  assert.ok(Math.abs(e.dist - 100) < 1e-9, "best 20 s is the sprint: 100 m, got " + e.dist);
  assert.equal(Modes.bestTimeEffort(pts, 300), null, "the ride lasted 200 s");
});

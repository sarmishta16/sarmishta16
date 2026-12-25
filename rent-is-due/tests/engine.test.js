// Rule tests. Run with: node --test tests/engine.test.js
const test = require("node:test"), assert = require("node:assert/strict"), E = require("../engine.js"); // tools and rules
const live = (seed, act) => { let s = E.newGame(seed); while (s.phase !== "end") s = E.sleep(E.choose(s, act(s))); return s; }; // play a whole month

test("a month number always gives the same month", () => { // fair challenges
  const a = live(77, () => 0), b = live(77, () => 0); // same choices twice
  assert.deepEqual(a, b); // identical results
}); // end of test

test("paydays are Fridays and rent day is day 30", () => { // calendar
  for (let d = 1; d <= 30; d++) if (E.payday(d)) assert.equal((d - 1) % 7, 4); // both on Friday
  assert.equal(E.DAYS, 30); // one month
}); // end of test

test("2,000 random months never crash, repeat a day or break a meter", () => { // robustness
  for (let i = 1; i <= 2000; i++) { // many months
    const r = E.rng(i); // random choices
    const s = live(i, (x) => { for (const m of E.METERS) assert.ok(x[m] >= 0 && x[m] <= 100); assert.ok(x.cash >= 0 && x.debt >= 0); return Math.floor(r() * E.event(x.now).o.length); }); // check every morning
    const days = s.seen.filter((x) => x !== "pay"); // normal days
    assert.equal(new Set(days).size, days.length); // all different
    assert.ok(E.score(s) >= 0 && E.score(s) <= 100); // sane score
  } // end of months
}); // end of test

test("follow up days only happen if you caused them", () => { // consequences
  const needs = E.EVENTS.filter((e) => e.need); // days with a cause
  for (const e of needs) assert.ok(E.EVENTS.some((x) => x.o.some((o) => o.set === e.need)), e.id); // every cause exists
  for (let i = 1; i < 400; i++) { let s = E.newGame(i); while (s.phase !== "end") { const e = E.event(s.now); if (e.need) assert.ok(s.has.includes(e.need)); s = E.sleep(E.choose(s, 0)); } } // and is respected
}); // end of test

test("the receipt adds up to the bank balance", () => { // honest money
  for (let i = 1; i < 300; i++) { // many months
    const s = live(i, (x) => E.event(x.now).o.length - 1); // always the last choice
    const total = 430 + s.receipt.reduce((t, l) => t + l.c, 0) - E.LIVING * s.seen.length - (s.over === "paid" ? E.RENT : 0); // work it out by hand
    assert.equal(s.cash - s.debt, total); // same answer
  } // end of months
}); // end of test

test("every choice has a result, and every gamble has both", () => { // complete writing
  for (const e of E.EVENTS) for (const o of e.o) { assert.ok(o.t && o.out, e.id); if (o.bad) assert.ok(o.p > 0 && o.p < 1 && o.bad.out, e.id); else assert.equal(o.p === undefined || Boolean(o.bad), true, e.id); } // nothing missing
}); // end of test

test("balance: sense beats luck, and extremes lose", () => { // difficulty
  const b = require("./balance.js"); // simulated people
  assert.ok(b["Balances it"].paid > 0.85); // sensible people make it
  assert.ok(b["Closes eyes and picks"].paid < 0.35); // luck is not a plan
  assert.ok(b["Never spends"].paid < 0.05); // misers burn out
  assert.ok(b["Treats themselves"].paid < 0.1); // big spenders go broke
}); // end of test

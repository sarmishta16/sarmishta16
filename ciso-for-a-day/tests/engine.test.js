// Rule tests. Run with: node --test tests/
const test = require("node:test"); // built in test runner
const assert = require("node:assert/strict"); // strict checks
const E = require("../engine.js"); // the rules

test("the same seed always gives the same year", () => { // repeatable games
  assert.deepEqual(E.schedule(42), E.schedule(42)); // identical schedules
  assert.notDeepEqual(E.schedule(1), E.schedule(2)); // different seeds differ
}); // end of test

test("every schedule has eight different crises, the exam fourth and ransomware seventh", () => { // schedule shape
  for (let seed = 0; seed < 500; seed++) { // many seeds
    const o = E.schedule(seed); // one schedule
    assert.equal(o.length, 8); // full length
    assert.equal(new Set(o).size, 8); // no repeats
    assert.equal(o[3], "exam"); // fixed exam
    assert.equal(o[6], "ransom"); // fixed finale
  } // end of seeds
}); // end of test

test("the radar always contains the real threat and never repeats an old one", () => { // honest hints
  let s = E.newGame(9); // fresh game
  while (s.phase !== "end" && !s.over) { // play along
    const r = E.radar(s); // the three hints
    assert.ok(r.includes(s.order[s.q])); // the truth is there
    assert.equal(new Set(r).size, r.length); // no duplicates
    for (const old of s.order.slice(0, s.q)) assert.ok(!r.includes(old)); // nothing already seen
    s = E.next(E.decide(E.endPlan(s), 0)); // move on
  } // end of play
}); // end of test

test("buying costs money, uses capacity and cannot be repeated", () => { // purchase rules
  const a = E.newGame(5); // fresh game
  const b = E.buy(a, "payment"); // buy one control
  assert.equal(b.cash, a.cash - 70); // paid for
  assert.deepEqual(a.owned, []); // the old state is untouched
  assert.equal(E.canBuy(b, "payment"), "Already in place"); // no repeats
  const c = E.buy(b, "train"); // second purchase
  assert.equal(E.canBuy(c, "ddos"), "Your team is at capacity"); // out of people
}); // end of test

test("each control really lowers exposure and nothing removes it completely", () => { // defense maths
  const all = E.CONTROLS.map((c) => c.id); // every control
  for (const c of E.CRISES) { // each crisis
    assert.equal(E.exposure([], c), 1); // undefended means fully exposed
    assert.ok(E.exposure(all, c) >= 0.12); // never perfect
    for (const id of Object.keys(c.guard)) { // each helpful control
      assert.ok(E.control(id), `${c.id} names a real control`); // no typos
      assert.ok(E.exposure([id], c) < 1); // it helps
    } // end of controls
  } // end of crises
}); // end of test

test("every control is useful in at least one crisis", () => { // no trap purchases
  for (const k of E.CONTROLS) assert.ok(E.CRISES.some((c) => c.guard[k.id]), k.id); // each earns its place
}); // end of test

test("meters stay between 0 and 100 and scores do too", () => { // safe numbers
  for (let seed = 1; seed < 300; seed++) { // many games
    const r = E.rng(seed); // random choices
    let s = E.newGame(seed); // fresh game
    while (s.phase !== "end") { // until the end
      s = E.next(E.decide(E.endPlan(s), Math.floor(r() * 3))); // random answers
      for (const m of E.METERS) assert.ok(s.meters[m] >= 0 && s.meters[m] <= 100); // in range
    } // end of game
    assert.ok(E.score(s) >= 0 && E.score(s) <= 100); // in range
  } // end of games
}); // end of test

test("acting out of turn is refused", () => { // phase rules
  const s = E.newGame(1); // fresh game
  assert.throws(() => E.decide(s, 0)); // no crisis yet
  assert.throws(() => E.next(s)); // quarter not finished
  assert.throws(() => E.buy(E.endPlan(s), "mfa")); // planning closed
}); // end of test

test("skill beats luck, and you need both investment and judgment", () => { // game balance
  const b = require("./balance.js"); // simulated results
  assert.ok(b["Thoughtful player"].survived > 0.9); // skill is rewarded
  assert.ok(b["Random clicks"].survived < 0.4); // luck is not enough
  assert.ok(b["Answers well, never invests"].survived < 0.3); // judgment alone fails
  assert.ok(b["Spends well, answers badly"].survived < 0.1); // tools alone fail
}); // end of test

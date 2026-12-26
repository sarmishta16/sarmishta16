// Rule tests. Run with: node --test tests/engine.test.js
const test = require("node:test"), assert = require("node:assert/strict"), E = require("../engine.js"); // tools and rules
const night = (id) => E.NIGHTS.find((n) => n.id === id); // look up a floor
const PERFECT = require("./perfect.json"); // one three star layout for every night

test("every floor plan is 14 by 12, walled in, and fully connected", () => { // valid maps
  for (const n of E.NIGHTS) { // each night
    assert.equal(n.map.length, 12); for (const row of n.map) assert.equal(row.length, 14); // right size
    for (let y = 0; y < 12; y++) for (let x = 0; x < 14; x++) if (!x || !y || x === 13 || y === 11) assert.ok("#WE".includes(E.cell(n, x, y)), `${n.id} edge`); // no holes in the outside
    const start = E.each(n, "E")[0], seen = new Set([`${start.x},${start.y}`]), q = [start]; // walk from the entrance
    while (q.length) { const p = q.pop(); for (const [dx, dy] of E.DIRS) { const k = `${p.x + dx},${p.y + dy}`; if (E.cell(n, p.x + dx, p.y + dy) !== "#" && !seen.has(k)) { seen.add(k); q.push({ x: p.x + dx, y: p.y + dy }); } } } // visit everything
    assert.equal(seen.size, E.each(n, ".DWEAI").length, n.id); // every room can be reached
  } // end of nights
}); // end of test

test("an unprotected museum is always robbed", () => { for (const n of E.NIGHTS) assert.equal(E.play(n, []).over.won, false, n.id); }); // threats are real

test("every night can be won with three stars", () => { // fair but hard
  for (const n of E.NIGHTS) { const items = PERFECT[n.id]; assert.ok(E.spent(items) <= n.budget); const placed = []; for (const it of items) { assert.equal(E.canPlace(n, placed, it.k, it.x, it.y), "", n.id); placed.push(it); } assert.equal(E.play(n, items).over.stars, 3, n.id); } // legal and perfect
}); // end of test

test("the same plan and orders always give the same night", () => { // honest replays
  for (const n of E.NIGHTS) { const orders = [{ type: "seal", at: 3 }, { type: "send", x: 5, y: 6, at: 4 }]; const a = E.play(n, PERFECT[n.id], orders), b = E.play(n, PERFECT[n.id], orders); assert.deepEqual(a.events, b.events); assert.deepEqual(a.over, b.over); } // identical
}); // end of test

test("locks delay but never detect, and cameras detect but never stop", () => { // the main lesson
  const n = night("first"), locks = E.each(n, "DWE").slice(0, 7).map((p) => ({ k: "lock", x: p.x, y: p.y })); // locks everywhere
  const free = E.play(n, []).time, slow = E.play(n, locks); assert.ok(slow.time > free + 3); assert.equal(slow.alarm, -1); assert.equal(slow.over.won, false); // slower, still robbed
  const cam = E.play(n, [{ k: "camera", x: 7, y: 3, d: 0 }, { k: "camera", x: 12, y: 1, d: 1 }]); assert.ok(cam.time < free + 1); // seen or not, not slowed
}); // end of test

test("an insider walks through locks and past cameras until the art moves", () => { // trust
  const n = night("inside"), s = E.play(n, [{ k: "lock", x: 6, y: 9 }, { k: "camera", x: 1, y: 9, d: 0 }]); // guard the art room
  const grab = s.events.find((e) => e.kind === "grab"); assert.ok(grab); assert.ok(!s.events.some((e) => e.kind === "pick")); assert.ok(s.alarm < 0 || s.alarm >= grab.at); // no alarm before the theft
}); // end of test

test("the hacker switches off the two best cameras", () => { // single point of failure
  const n = night("zero"), s = E.prepare(n, [{ k: "camera", x: 6, y: 8, d: 1 }, { k: "camera", x: 8, y: 10, d: 3 }, { k: "camera", x: 1, y: 5, d: 0 }]); assert.equal(s.dark.size, 2); // two go dark
}); // end of test

test("no single tool is enough, across 900 random layouts a night", () => { // defense in depth
  const b = require("./balance.js"); // simulated players
  for (const [id, row] of Object.entries(b)) for (const k of ["Only locks", "Only cameras", "Only lasers", "Only decoys"]) assert.ok(row[k] < 5, `${id} ${k} ${row[k]}`); // none carries a night
}); // end of test

test("random nights never crash and always end", () => { // robustness
  const r = E.rng(5); // random museums and random orders
  for (const n of E.NIGHTS) for (let i = 0; i < 250; i++) { const items = [], ks = Object.keys(E.TOOLS); for (let t = 0; t < 60; t++) { const k = ks[Math.floor(r() * 5)], sp = E.each(n, E.TOOLS[k].on), p = sp[Math.floor(r() * sp.length)]; if (!E.canPlace(n, items, k, p.x, p.y)) items.push({ k, x: p.x, y: p.y, d: Math.floor(r() * 4) }); } const orders = Array.from({ length: 5 }, (_, j) => (j === 2 ? { type: "seal", at: 6 } : { type: "send", x: Math.floor(r() * 14), y: Math.floor(r() * 12), at: 2 + j * 3 })); const s = E.play(n, items, orders); assert.ok(s.over && s.time <= 101); assert.ok(s.over.stars >= 0 && s.over.stars <= 3); } // every night finishes
}); // end of test

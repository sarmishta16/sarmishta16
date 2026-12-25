// Rent Is Due: the rules. Nothing is drawn here, so every rule can be tested.
(function (root) { // keep names private
  "use strict"; // catch silent mistakes
  const inNode = typeof module !== "undefined" && module.exports; // true during tests
  const { EVENTS, PAYDAY } = inNode ? require("./content.js") : root.RentContent; // the month's possibilities
  const DAYS = 30, RENT = 1650, PAY = 920, CARD = 500; // the numbers that ruin your life
  const LIVING = 14; // fares, coffee and soap, every single day
  const FADE = { e: -2, j: -4, w: -1 }; // what an ordinary day takes out of you
  const METERS = ["e", "j", "w"]; // energy, joy and work
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n)); // keep a number inside limits
  const weekend = (day) => (day - 1) % 7 >= 5; // day 1 is a Monday
  const payday = (day) => day === 12 || day === 26; // two Fridays a month

  function rng(a) { // small seeded generator (mulberry32)
    a >>>= 0; // use 32 bits
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // next number from 0 to 1
  } // end of rng

  function pick(s) { // choose today's event
    if (payday(s.day)) return PAYDAY.id; // paydays are fixed
    const kind = weekend(s.day) ? "end" : "week"; // type of day
    const possible = EVENTS.filter((e) => (!e.when || e.when === kind) && (!e.need || s.has.includes(e.need)) && (!e.not || !s.has.includes(e.not))); // what makes sense today
    const fresh = possible.filter((e) => !s.seen.includes(e.id)); // what has not happened yet
    const ok = fresh.length ? fresh : possible.filter((e) => !s.seen.slice(-12).includes(e.id)); // repeat something old only when nothing new is left
    const r = rng(s.seed * 101 + s.day)(); // today's luck
    const weight = (e) => (e.need ? 4 : e.when === "end" ? 9 : e.when ? 1.6 : 1); // follow ups and themed days come first
    let n = r * ok.reduce((t, e) => t + weight(e), 0); // a point on the wheel
    for (const e of ok) { n -= weight(e); if (n <= 0) return e.id; } // where it lands
    return ok[ok.length - 1].id; // safety for rounding
  } // end of pick

  const event = (id) => (id === PAYDAY.id ? PAYDAY : EVENTS.find((e) => e.id === id)); // look up an event

  function newGame(seed) { // move in
    const s = { seed: seed >>> 0, day: 1, cash: 430, debt: 0, e: 70, j: 65, w: 60, has: [], seen: [], receipt: [], phase: "choose", last: null, over: null }; // day one
    s.now = pick(s); // the first event
    return s; // ready
  } // end of newGame

  function spend(s, amount) { // move money, using the credit card when cash runs out
    if (amount >= 0) { const back = Math.min(s.debt, amount); s.debt -= back; s.cash += amount - back; return; } // income pays off the card first
    s.cash += amount; // take it from the account
    if (s.cash < 0) { s.debt -= s.cash; s.cash = 0; } // the rest goes on the card
  } // end of spend

  function choose(state, index) { // live through today
    if (state.phase !== "choose") throw new Error("Today is already over"); // wrong moment
    const s = JSON.parse(JSON.stringify(state)), ev = event(s.now), o = ev.o[index]; // work on a copy
    if (!o) throw new Error("Unknown choice"); // bad index
    const lucky = !o.bad || rng(s.seed * 977 + s.day * 13 + index)() < o.p; // did the gamble work
    const r = lucky ? { ...o, c: (o.c || 0) + (o.gain || 0) } : { e: o.e, c: o.c, ...o.bad }; // which version happened
    const before = { cash: s.cash - s.debt, e: s.e, j: s.j, w: s.w }; // remember the morning
    if (payday(s.day)) { spend(s, PAY); s.receipt.push({ day: s.day, t: "PAYCHECK", c: PAY }); } // money arrives
    spend(s, r.c || 0); // today's price
    spend(s, -LIVING); // the cost of existing
    for (const m of METERS) s[m] = clamp(s[m] + (r[m] || 0) + FADE[m] + (m === "e" && weekend(s.day) ? 5 : 0), 0, 100); // weekends help a little
    if (lucky && o.set && !s.has.includes(o.set)) s.has.push(o.set); // new possession
    if (o.clear) s.has = s.has.filter((x) => x !== o.clear); // lost possession
    s.seen.push(ev.id); // no repeats
    s.receipt.push({ day: s.day, t: ev.t, did: o.t, c: r.c || 0 }); // print a line
    s.last = { id: ev.id, index, lucky, gamble: Boolean(o.bad), out: r.out, c: r.c || 0, before }; // facts for the result
    s.phase = "result"; // show what happened
    if (s.debt > CARD) s.over = "card"; // declined
    else s.over = METERS.find((m) => s[m] <= 0) || null; // or something else gave out
    return s; // tonight
  } // end of choose

  function sleep(state) { // go to the next day
    if (state.phase !== "result") throw new Error("Finish today first"); // wrong moment
    const s = JSON.parse(JSON.stringify(state)); // work on a copy
    if (s.over) { s.phase = "end"; return s; } // the month ended early
    if (s.day === DAYS) { // rent day
      s.over = s.cash >= RENT ? "paid" : "short"; // the only question that matters
      s.short = Math.max(0, RENT - s.cash); // how much was missing
      if (s.over === "paid") s.cash -= RENT; // goodbye
      s.phase = "end"; // final screen
      return s; // done
    } // end of rent day
    s.day += 1; // tomorrow
    s.now = pick(s); // something new
    s.phase = "choose"; // your move
    return s; // morning
  } // end of sleep

  function score(s) { // turn the month into one number
    if (s.over !== "paid") return Math.round((s.day / DAYS) * 40); // up to 40 for effort
    return Math.round(45 + clamp(s.cash / 12, 0, 35) + (s.e + s.j + s.w) / 15); // money left plus how you feel
  } // end of score

  const api = { DAYS, RENT, PAY, CARD, LIVING, METERS, EVENTS, event, newGame, choose, sleep, score, weekend, payday, rng }; // public rules
  if (inNode) module.exports = api; // share with Node
  else root.RentEngine = api; // share with the browser
})(typeof self !== "undefined" ? self : this); // work in both places

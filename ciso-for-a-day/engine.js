// CISO for a Day: the rules. No drawing happens here, so every rule can be tested.
(function (root) { // wrap the file so its names stay private
  "use strict"; // catch silent mistakes
  const inNode = typeof module !== "undefined" && module.exports; // true when tests load this file
  const { CONTROLS, CRISES } = inNode ? require("./content.js") : root.CisoContent; // load the game data
  const QUARTERS = 8; // the game lasts two years
  const METERS = ["customers", "regulator", "board", "team"]; // the four kinds of trust
  const MIN_EXPOSURE = 0.12; // no defense is ever perfect
  const REST = { id: "rest", cost: 50, gain: 14 }; // paying for recovery time
  const PRESSURE = 1.5; // how hard every crisis hits, tuned with tests/balance.js

  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n)); // keep a number inside limits
  const control = (id) => CONTROLS.find((c) => c.id === id); // look up a control
  const crisis = (id) => CRISES.find((c) => c.id === id); // look up a crisis

  // A small seeded random generator (mulberry32), so one seed always gives the same game.
  function rng(seed) { // start from a whole number
    let a = seed >>> 0; // keep it as 32 bits
    return function () { // each call gives the next number
      a = (a + 0x6d2b79f5) >>> 0; // step the state
      let t = Math.imul(a ^ (a >>> 15), 1 | a); // mix the bits
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; // mix them again
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296; // turn them into 0 to 1
    }; // end of generator
  } // end of rng

  function shuffle(list, rand) { // fair shuffle that leaves the input alone
    const a = list.slice(); // work on a copy
    for (let i = a.length - 1; i > 0; i--) { // walk backwards
      const j = Math.floor(rand() * (i + 1)); // pick a partner
      [a[i], a[j]] = [a[j], a[i]]; // swap the two
    } // end of walk
    return a; // give back the shuffled copy
  } // end of shuffle

  // Decide the year ahead: the exam is always quarter 4 and ransomware is always quarter 7.
  function schedule(seed) { // same seed, same storm
    const rand = rng(seed); // seeded randomness
    const pool = shuffle(CRISES.map((c) => c.id).filter((id) => id !== "exam" && id !== "ransom"), rand); // everything else
    const order = pool.slice(0, QUARTERS - 2); // choose six of them
    order.splice(3, 0, "exam"); // place the exam
    order.splice(6, 0, "ransom"); // place the big one
    return order; // eight crises
  } // end of schedule

  // Threat intelligence: the real next crisis hidden among two others, so planning matters.
  function radar(state) { // look at the current quarter
    const real = state.order[state.q]; // what is truly coming
    const rand = rng(state.seed * 31 + state.q + 7); // stable for this quarter
    const seen = new Set(state.order.slice(0, state.q + 1)); // past crises are no longer useful decoys
    const decoys = shuffle(CRISES.map((c) => c.id).filter((id) => !seen.has(id)), rand).slice(0, 2); // two believable others
    return shuffle([real, ...decoys], rand); // hide the real one
  } // end of radar

  const budgetFor = (board) => Math.round((230 + board * 1.7) / 10) * 10; // a board that trusts you funds you
  const capacity = (s) => (s.meters.team >= 75 ? 3 : s.meters.team >= 35 ? 2 : 1); // tired teams finish less

  function newGame(seed) { // make a fresh company
    const s = { seed: seed >>> 0, q: 0, phase: "plan", cash: 0, loss: 0, owned: [], started: 0, log: [], over: null, last: null }; // starting facts
    s.order = schedule(s.seed); // fix the crises
    s.meters = { customers: 70, regulator: 60, board: 60, team: 70 }; // starting trust
    s.cash = budgetFor(s.meters.board); // first budget
    return s; // ready to play
  } // end of newGame

  const copy = (s) => JSON.parse(JSON.stringify(s)); // never change the caller's state

  function canBuy(s, id) { // check a purchase and explain a refusal
    if (s.phase !== "plan") return "Planning is closed"; // wrong moment
    const item = id === REST.id ? REST : control(id); // find the item
    if (!item) return "Unknown investment"; // bad id
    if (s.owned.includes(id)) return "Already in place"; // no double buying
    if (s.started >= capacity(s)) return "Your team is at capacity"; // people are limited
    if (s.cash < item.cost) return "Not enough budget"; // money is limited
    return ""; // empty means yes
  } // end of canBuy

  function buy(state, id) { // spend money on a control
    const why = canBuy(state, id); // check first
    if (why) throw new Error(why); // refuse bad moves
    const s = copy(state); // work on a copy
    const item = id === REST.id ? REST : control(id); // find the item
    s.cash -= item.cost; // pay for it
    s.started += 1; // use one slot
    if (id === REST.id) s.meters.team = clamp(s.meters.team + REST.gain, 0, 100); // rest helps people
    else s.owned.push(id); // the control is in place
    return s; // give back the new state
  } // end of buy

  function endPlan(state) { // lock the plan and let the quarter happen
    if (state.phase !== "plan") throw new Error("Planning is closed"); // wrong moment
    const s = copy(state); // work on a copy
    s.phase = "crisis"; // trouble arrives
    return s; // give back the new state
  } // end of endPlan

  // Exposure runs from 1 (nothing in place) down to a floor, because no control is perfect.
  function exposure(owned, c) { // which controls matter for this crisis
    const cut = Object.entries(c.guard).reduce((sum, [id, w]) => sum + (owned.includes(id) ? w : 0), 0); // add up the help
    return clamp(1 - cut, MIN_EXPOSURE, 1); // stay above the floor
  } // end of exposure

  function decide(state, index) { // play one of the three choices
    if (state.phase !== "crisis") throw new Error("There is no crisis to answer"); // wrong moment
    const s = copy(state); // work on a copy
    const c = crisis(s.order[s.q]); // this quarter's crisis
    const pick = c.choices[index]; // the chosen response
    if (!pick) throw new Error("Unknown choice"); // bad index
    const x = exposure(s.owned, c); // how open you were
    const force = x * pick.mult; // defenses times response
    const damage = Math.round((c.loss * force) / 10) * 10; // money lost
    const overspend = Math.max(0, pick.cost - s.cash); // spending you had not budgeted
    const before = copy(s.meters); // remember for the debrief
    for (const m of METERS) { // move each meter
      const hurt = Math.round((c.hit[m] || 0) * force * PRESSURE); // crisis damage
      s.meters[m] = clamp(s.meters[m] - hurt + (pick.fx[m] || 0), 0, 100); // apply damage and side effects
    } // end of meters
    if (overspend > 0) s.meters.board = clamp(s.meters.board - Math.ceil(overspend / 12), 0, 100); // boards dislike surprises
    if (force <= 0.25) s.meters.board = clamp(s.meters.board + 5, 0, 100); // a quiet win earns trust
    s.cash = Math.max(0, s.cash - pick.cost); // pay for the response
    s.loss += damage; // add to the running total
    s.last = { id: c.id, index, exposure: x, damage, overspend, before, after: copy(s.meters), helped: Object.keys(c.guard).filter((id) => s.owned.includes(id)), missing: Object.keys(c.guard).filter((id) => !s.owned.includes(id)) }; // facts for the debrief
    s.log.push({ id: c.id, index, damage, exposure: x }); // facts for the scorecard
    s.phase = "debrief"; // time to learn
    const dead = METERS.find((m) => s.meters[m] <= 0); // did any trust run out
    if (dead) s.over = { won: false, why: dead }; // the game is lost
    else if (s.q === QUARTERS - 1) s.over = { won: true, why: "finished" }; // two years survived
    return s; // give back the new state
  } // end of decide

  function next(state) { // move to the next quarter
    if (state.phase !== "debrief") throw new Error("Finish the quarter first"); // wrong moment
    const s = copy(state); // work on a copy
    if (s.over) { s.phase = "end"; return s; } // show the scorecard
    s.q += 1; // the calendar moves
    s.started = 0; // the team is free again
    s.meters.team = clamp(s.meters.team + 3, 0, 100); // a little natural recovery
    s.cash = Math.min(s.cash, 120) + budgetFor(s.meters.board); // only a little budget carries over
    s.phase = "plan"; // plan again
    return s; // give back the new state
  } // end of next

  function score(s) { // turn the whole run into 0 to 100
    const trust = METERS.reduce((sum, m) => sum + s.meters[m], 0) / METERS.length; // average trust
    const money = 100 * clamp(1 - s.loss / 3000, 0, 1); // losing three million scores zero here
    const raw = 0.65 * trust + 0.35 * money; // trust matters most
    const played = s.log.length / QUARTERS; // losing early costs points
    return Math.round(s.over && s.over.won ? raw : raw * 0.5 * played); // losers get at most half
  } // end of score

  function rank(s) { // give the run a title
    if (!s.over || !s.over.won) return { customers: "Lost the customers", regulator: "Lost the license", board: "Shown the door", team: "Ran out of people" }[s.over ? s.over.why : "board"]; // how it ended
    const n = score(s); // the final number
    return n >= 76 ? "Harbor legend" : n >= 65 ? "Steady hand" : n >= 50 ? "Weathered captain" : "Still afloat"; // four winning ranks
  } // end of rank

  const api = { QUARTERS, METERS, REST, CONTROLS, CRISES, control, crisis, newGame, canBuy, buy, endPlan, decide, next, radar, capacity, budgetFor, exposure, score, rank, schedule, rng }; // public rules
  if (inNode) module.exports = api; // share with Node tests
  else root.CisoEngine = api; // share with the browser
})(typeof self !== "undefined" ? self : this); // work in both places

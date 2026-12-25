// Plays thousands of games with different styles to check that skill matters.
const E = require("../engine.js"); // load the rules
const GAMES = Number(process.argv[2] || 2000); // how many games per style

// Buy controls in the order a style prefers until money or people run out.
function shop(s, order) { // order is a list of ids
  for (const id of order) if (!E.canBuy(s, id)) s = E.buy(s, id); // buy whatever is allowed
  return s; // the finished plan
} // end of shop

const mix = (list, r) => list.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]); // random order
const ids = E.CONTROLS.map((c) => c.id); // every control id
const styles = { // four ways to play
  "Does nothing": { plan: (s) => s, pick: () => 2 }, // buys nothing, worst answers
  "Random clicks": { plan: (s, r) => shop(s, mix([...ids, "rest"], r)), pick: (s, r) => Math.floor(r() * 3) }, // pure luck
  "Spends well, answers badly": { plan: (s) => shop(s, byRadar(s)), pick: () => 2 }, // tools without judgment
  "Answers well, never invests": { plan: (s) => s, pick: best }, // judgment without tools
  "Thoughtful player": { plan: (s) => shop(s.meters.team < 45 ? shop(s, ["rest"]) : s, byRadar(s)), pick: best }, // both
}; // end of styles

function byRadar(s) { // value each control by the threats on the radar
  const seen = E.radar(s).map(E.crisis); // the three possible threats
  const worth = (id) => seen.reduce((sum, c) => sum + (c.guard[id] || 0) * (c.loss + 400), 0) / E.control(id).cost; // help per dollar
  return ids.slice().sort((a, b) => worth(b) - worth(a)); // best value first
} // end of byRadar

function best(s) { // choose the response that hurts least
  const m = E.crisis(s.order[s.q]).choices.map((c) => c.mult); // damage multipliers
  return m.indexOf(Math.min(...m)); // the lowest one
} // end of best

function run(style, seed) { // play one full game
  const r = E.rng(seed + 99); // choices get their own randomness
  let s = E.newGame(seed); // fresh company
  while (s.phase !== "end") { // until the scorecard
    s = E.endPlan(style.plan(s, r)); // invest
    s = E.next(E.decide(s, style.pick(s, r))); // respond and move on
  } // end of game
  return s; // final state
} // end of run

const out = {}; // results by style
for (const [name, style] of Object.entries(styles)) { // each style
  const ends = Array.from({ length: GAMES }, (_, i) => run(style, i + 1)); // many games
  const scores = ends.map(E.score).sort((a, b) => a - b); // sorted scores
  out[name] = { survived: ends.filter((s) => s.over.won).length / GAMES, median: scores[GAMES >> 1], top: scores[GAMES - 1], loss: Math.round(ends.reduce((t, s) => t + s.loss, 0) / GAMES) }; // summary numbers
} // end of styles
if (require.main === module) console.table(out); // print when run directly
module.exports = out; // share with the tests

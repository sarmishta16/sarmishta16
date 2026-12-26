// Tries thousands of layouts on every night to check that each one is hard but beatable
const E = require("../engine.js"); // the simulation
const N = Number(process.argv[2] || 900); // layouts per style
function fill(night, kinds, r) { // spend the budget at random on some kinds of tool
  const items = []; // nothing yet
  for (let tries = 0; tries < 200; tries++) { const k = kinds[Math.floor(r() * kinds.length)], spots = E.each(night, E.TOOLS[k].on), p = spots[Math.floor(r() * spots.length)]; if (!E.canPlace(night, items, k, p.x, p.y)) items.push({ k, x: p.x, y: p.y, d: Math.floor(r() * 4) }); } // keep adding what fits
  return items; // a random museum
} // end of fill
const styles = { "All tools": ["lock", "camera", "laser", "guard", "decoy"], "Only locks": ["lock"], "Only cameras": ["camera"], "Only lasers": ["laser"], "Only guards": ["guard"], "Only decoys": ["decoy"], "Detect and delay": ["lock", "camera", "laser"] }; // ways to spend
const out = {}; // results
for (const night of E.NIGHTS) { // every night
  const row = { Nothing: E.play(night, []).over.won ? 100 : 0 }; let stars = 0, bestItems = null; // an empty museum first
  for (const [name, kinds] of Object.entries(styles)) { let w = 0; const r = E.rng(night.name.length * 77 + name.length); for (let i = 0; i < N; i++) { const it = fill(night, kinds, r), o = E.play(night, it).over; if (o.won) w++; if (o.stars > stars) { stars = o.stars; bestItems = it; } } row[name] = Math.round((1000 * w) / N) / 10; } // share of wins
  row.stars = stars; out[night.id] = row; if (process.argv[3]) console.log(night.id, JSON.stringify(bestItems)); // best found
} // end of nights
if (require.main === module) console.table(out); // print when run directly
module.exports = out; // share with tests

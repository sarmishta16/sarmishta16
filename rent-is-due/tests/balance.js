// Plays thousands of months with different personalities
const E = require("../engine.js"); // the rules
const N = Number(process.argv[2] || 2000); // months per personality
const avg = (o, k) => (o.bad ? o.p * ((o[k] || 0) + (k === "c" ? o.gain || 0 : 0)) + (1 - o.p) * (o.bad[k] ?? (k === "e" || k === "c" ? o[k] || 0 : 0)) : o[k] || 0); // expected effect
const top = (o, f) => o.map((x, i) => [f(x), i]).sort((a, b) => b[0] - a[0])[0][1]; // index of the best value
const people = { // five ways to live
  "Closes eyes and picks": (s, o, r) => Math.floor(r() * o.length), // random
  "Never spends": (s, o) => top(o, (x) => avg(x, "c")), // miser
  "Treats themselves": (s, o) => top(o, (x) => avg(x, "j")), // joy only
  "Lives for work": (s, o) => top(o, (x) => avg(x, "w")), // work only
  "Balances it": (s, o) => { // sensible
    const need = (v) => (v < 25 ? 3.2 : v < 45 ? 1.6 : v < 70 ? 0.7 : 0.25); // low meters matter more
    return top(o, (x) => avg(x, "c") * 0.42 + avg(x, "e") * need(s.e) + avg(x, "j") * need(s.j) + avg(x, "w") * need(s.w)); // weigh everything
  }, // end of sensible
}; // end of people
const out = {}; // results
for (const [name, act] of Object.entries(people)) { // each personality
  const why = {}, scores = []; // how months end
  for (let i = 1; i <= N; i++) { // many months
    const r = E.rng(i + 5); let s = E.newGame(i); // fresh month
    while (s.phase !== "end") s = E.sleep(E.choose(s, act(s, E.event(s.now).o, r))); // live it
    why[s.over] = (why[s.over] || 0) + 1; scores.push(E.score(s)); // record the ending
  } // end of months
  scores.sort((a, b) => a - b); // order the scores
  out[name] = { paid: (why.paid || 0) / N, short: (why.short || 0) / N, card: (why.card || 0) / N, energy: (why.e || 0) / N, joy: (why.j || 0) / N, work: (why.w || 0) / N, median: scores[N >> 1], best: scores[N - 1] }; // summary
} // end of people
if (require.main === module) console.table(out); // print when run directly
module.exports = out; // share with tests

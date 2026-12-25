// CISO for a Day: the screen. It reads the rules in engine.js and never changes them.
{ // keep names private to this file
  const E = window.CisoEngine; // the rules
  const $ = (id) => document.getElementById(id); // short element lookup
  const KEY = "ciso-for-a-day-v1"; // where the browser keeps a game in progress
  const NAMES = { customers: "Customers", regulator: "Regulator", board: "Board", team: "Team" }; // meter labels
  const usd = (k) => (k >= 1000 ? `$${(k / 1000).toFixed(2)}M` : `$${k}K`); // thousands into readable money
  let s; // the current game state
  let note = ""; // a short message such as why a purchase failed

  const freshSeed = () => 1 + Math.floor(Math.random() * 99999); // a short number that is easy to share
  function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play without saving */ } } // remember the game
  function load() { // restore a saved game if it is healthy
    try { // storage may be blocked or damaged
      const old = JSON.parse(localStorage.getItem(KEY)); // read it
      if (old && Array.isArray(old.order) && old.order.every(E.crisis) && old.meters && old.owned.every(E.control)) return old; // only trust complete saves
    } catch { /* ignore a broken save */ } // fall through to a new game
    return E.newGame(freshSeed()); // otherwise start fresh
  } // end of load

  // Choices appear in a different order each game, so position never gives the answer away.
  function choiceOrder() { // stable within one quarter
    const r = E.rng(s.seed * 17 + s.q); // seeded randomness
    return [0, 1, 2].map((i) => [r(), i]).sort((a, b) => a[0] - b[0]).map((p) => p[1]); // shuffled positions
  } // end of choiceOrder

  function drawScene() { // the harbor mirrors the company
    const low = Math.min(...E.METERS.map((m) => s.meters[m])); // the weakest kind of trust
    const badHit = s.phase === "debrief" && s.last.exposure * E.crisis(s.last.id).choices[s.last.index].mult > 0.6; // a heavy blow
    $("scene").className = s.phase === "crisis" || badHit || low < 25 ? "storm" : low < 48 ? "uneasy" : "calm"; // choose the weather
    const power = s.owned.length / E.CONTROLS.length; // how much defense is built
    $("beamGroup").style.transform = `translate(926px, 130px) rotate(${184 - power * 8}deg) scale(${0.35 + power * 1.1}, ${0.5 + power * 0.7})`; // a stronger beam
    $("beamGroup").style.opacity = 0.55 + power * 0.45; // and a brighter one
    $("windows").style.fill = s.meters.team > 55 ? "#ffd257" : s.meters.team > 30 ? "#b98a3a" : "#3a4d58"; // tired teams dim the house
    const n = Math.ceil(s.meters.customers / 14); // boats stand for customers
    $("boats").innerHTML = Array.from({ length: n }, (_, i) => { // draw each boat
      const x = 70 + ((i * 263) % 690), y = 338 + ((i * 37) % 52), k = 0.6 + ((i * 37) % 52) / 90; // spread them out, nearer ones larger
      return `<g transform="translate(${x} ${y}) scale(${k})"><path fill="#fffaf2" d="M0 0V-46L30-6z"/><path fill="#f0cba8" d="M-3 0V-36L-20-6z"/><path fill="#d8322f" d="M-26 0h62L26 14h-42z"/></g>`; // sails and hull
    }).join(""); // one block of drawing
  } // end of drawScene

  function drawStatus() { // calendar and meters
    $("calendar").innerHTML = Array.from({ length: E.QUARTERS }, (_, i) => `<li class="${i < s.q || s.phase === "end" ? "done" : i === s.q ? "now" : ""}"${i === s.q ? ' aria-current="step"' : ""}>${i + 1}</li>`).join(""); // eight quarters
    $("meters").innerHTML = E.METERS.map((m) => `<div class="meter ${s.meters[m] < 30 ? "low" : ""}"><span>${NAMES[m]}</span> <b>${s.meters[m]}</b><div class="bar" role="img" aria-label="${NAMES[m]} trust ${s.meters[m]} of 100"><i style="width:${s.meters[m]}%"></i></div></div>`).join(""); // four meters
  } // end of drawStatus

  function planView() { // choose investments
    const left = E.capacity(s) - s.started; // free team slots
    const card = (id, name, cost, what, tag) => { // one shelf item
      const owned = s.owned.includes(id), why = E.canBuy(s, id); // its state
      return `<button class="item ${owned ? "owned" : ""}" data-buy="${id}" aria-disabled="${Boolean(why)}"><span class="row"><strong>${name}</strong><strong>${owned ? "In place" : usd(cost)}</strong></span><em>${what}</em><small>${tag}</small></button>`; // its button
    }; // end of card
    return `<h2>Quarter ${s.q + 1}: where does the money go?</h2>
      <p class="lead">${s.q === 0 ? "Four kinds of trust keep the company alive. If any one hits zero, it is over. Buy defenses now, because one crisis arrives every quarter." : "Unspent money mostly disappears at the end of the quarter, so plan ahead."}</p>
      <h3 class="sub">On the radar. One of these is coming</h3>
      <div class="radar">${E.radar(s).map((id) => `<div>${E.crisis(id).title}<small>${E.crisis(id).tech}</small></div>`).join("")}</div>
      <h3 class="sub">Investments</h3>
      <div class="purse" aria-live="polite"><span><b>${usd(s.cash)}</b> to spend</span><span><b>${left}</b> ${left === 1 ? "project" : "projects"} your team can still take on</span><span>${note}</span></div>
      <div class="shelf">${E.CONTROLS.map((c) => card(c.id, c.name, c.cost, c.what, c.fn)).join("")}${card("rest", "Give the team a quiet week", E.REST.cost, `Raises team trust by ${E.REST.gain}. You can do this more than once.`, "People")}</div>
      <button class="go" data-act="end">Start the quarter</button>`; // finish planning
  } // end of planView

  function crisisView() { // answer the crisis
    const c = E.crisis(s.order[s.q]); // this quarter's trouble
    return `<div class="crisis"><div><h2>${c.title}</h2><p class="lead">${c.story}</p><p class="tech">${c.tech}</p></div>
      <div><p class="purse"><span><b>${usd(s.cash)}</b> left for the response</span></p><div class="choices">${choiceOrder().map((i) => { // each option in shuffled order
        const o = c.choices[i], over = o.cost > s.cash; // does it break the budget
        return `<button class="choice" data-pick="${i}"><span>${o.t}</span><span>${o.cost ? usd(o.cost) : "No cost"}${over ? "<br>over budget" : ""}</span></button>`; // its button
      }).join("")}</div>${c.choices.some((o) => o.cost > s.cash) ? '<p class="tech">You can go over budget, but the board will remember it.</p>' : ""}</div></div>`; // explain overspending
  } // end of crisisView

  function debriefView() { // explain what happened
    const c = E.crisis(s.last.id), o = c.choices[s.last.index]; // what was chosen
    const list = (ids) => ids.map((id) => E.control(id).name.toLowerCase()).join(", "); // readable control names
    const worst = E.METERS.map((m) => [s.last.after[m] - s.last.before[m], m]).sort((a, b) => a[0] - b[0])[0]; // the biggest drop
    return `<h2>${o.out}</h2>
      <div class="facts"><div><span>Losses</span><b>${s.last.damage ? usd(s.last.damage) : "$0"}</b></div><div><span>Attack your defenses stopped</span><b>${Math.round((1 - s.last.exposure) * 100)}%</b></div><div><span>${worst[0] < 0 ? `Biggest hit: ${NAMES[worst[1]].toLowerCase()}` : "Trust held steady"}</span><b>${worst[0] < 0 ? `down ${-worst[0]}` : "no drop"}</b></div></div>
      <p class="lesson">${c.lesson}</p>
      <p class="why">${s.last.helped.length ? `<strong>What helped:</strong> ${list(s.last.helped)}. ` : "<strong>Nothing you had built was aimed at this.</strong> "}${s.last.missing.length ? `<strong>What would have helped:</strong> ${list(s.last.missing)}.` : "You had every defense that mattered here."}${s.last.overspend ? ` You went ${usd(s.last.overspend)} over budget, which cost you with the board.` : ""}</p>
      <button class="go" data-act="next">${s.over ? "See your scorecard" : `Go to quarter ${s.q + 2}`}</button>`; // move on
  } // end of debriefView

  function endView() { // the final scorecard
    const won = s.over.won, fns = ["Govern", "Identify", "Protect", "Detect", "Respond", "Recover"]; // the six NIST functions
    const gaps = fns.filter((f) => !s.owned.some((id) => E.control(id).fn === f)); // functions never funded
    return `<div class="end"><div><h2>${E.rank(s)}</h2><p class="big" aria-label="Score ${E.score(s)} of 100">${E.score(s)}</p><p class="lead">${won ? `Harborlight Pay is still open after two years, with ${usd(s.loss)} in losses.` : `You lasted ${s.log.length} of ${E.QUARTERS} quarters, with ${usd(s.loss)} in losses. The ${NAMES[s.over.why].toLowerCase()} meter ran out.`}</p>
      <p class="why">${gaps.length ? `You never funded: <strong>${gaps.join(", ")}</strong>. In NIST CSF 2.0 terms, that is your next budget request.` : "You funded all six NIST CSF 2.0 functions. That is rarer than it should be."}</p>
      <div class="acts"><button class="go" data-act="new">Play a new company</button><button class="plain" data-act="same">Replay this one</button><button class="plain" data-act="copy">Copy my result</button></div><p class="tech" id="copied" aria-live="polite">Company number ${s.seed}. The same number gives the same crises.</p></div>
      <div><h3 class="sub" style="margin-top:0">Your two years</h3><ol class="log">${s.log.map((l) => `<li><strong>${E.crisis(l.id).title}</strong><b>${l.damage ? usd(l.damage) : "$0"}</b><small>${E.crisis(l.id).choices[l.index].t}</small></li>`).join("")}</ol></div></div>`; // the full story
  } // end of endView

  function draw(move) { // refresh everything
    drawScene(); drawStatus(); // picture and meters
    $("stage").innerHTML = { plan: planView, crisis: crisisView, debrief: debriefView, end: endView }[s.phase](); // the current step
    save(); // keep progress
    if (move) { $("stage").focus({ preventScroll: true }); $("stage").scrollIntoView({ block: "start" }); window.scrollBy(0, -$("status").offsetHeight); } // bring the new step into view
  } // end of draw

  function start(seed) { s = E.newGame(seed); note = ""; draw(false); window.scrollTo(0, 0); } // begin a company

  $("stage").addEventListener("click", (e) => { // one listener for every button in the stage
    const b = e.target.closest("button"); // the button that was pressed
    if (!b) return; // ignore other clicks
    if (b.dataset.buy) { // a purchase
      const id = b.dataset.buy, why = E.canBuy(s, id); // can it happen
      note = why ? `${why}.` : ""; // explain a refusal
      if (!why) s = E.buy(s, id); // make the purchase
      draw(false); // refresh in place
      document.querySelector(`[data-buy="${id}"]`).focus({ preventScroll: true }); // keep keyboard position
    } else if (b.dataset.pick) { s = E.decide(s, Number(b.dataset.pick)); draw(true); } // a crisis response
    else if (b.dataset.act === "end") { note = ""; s = E.endPlan(s); draw(true); } // finish planning
    else if (b.dataset.act === "next") { s = E.next(s); draw(true); } // next quarter or scorecard
    else if (b.dataset.act === "new") start(freshSeed()); // different company
    else if (b.dataset.act === "same") start(s.seed); // same company again
    else if (b.dataset.act === "copy") { // share the result
      const text = `CISO for a Day: I scored ${E.score(s)} (${E.rank(s)}) running security at Harborlight Pay, company number ${s.seed}.`; // a short brag
      navigator.clipboard.writeText(text).then(() => { $("copied").textContent = "Copied. Paste it anywhere."; }, () => { $("copied").textContent = text; }); // copy, or show the text to copy by hand
    } // end of actions
  }); // end of listener
  $("restart").addEventListener("click", () => start(freshSeed())); // footer restart

  const narrow = window.matchMedia("(max-width: 560px)"); // phones
  const frame = () => document.querySelector("#scene svg").setAttribute("preserveAspectRatio", narrow.matches ? "xMaxYMax slice" : "xMidYMax slice"); // keep the lighthouse in the picture
  narrow.addEventListener("change", frame); // follow rotation and resizing
  frame(); // set it once now
  s = load(); // resume or begin
  draw(false); // first picture
} // end of file

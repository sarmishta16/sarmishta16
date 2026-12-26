// Heist in Reverse: controls, panels, sound and saving.
{ // keep names private
  const E = window.HeistEngine, A = window.HeistArt, $ = (id) => document.getElementById(id); // rules, drawing and lookup
  const KEY = "heist-in-reverse-v1", map = $("map"), pen = map.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches; // save name and canvas
  const NAMES = Object.keys(E.TOOLS), sec = (n) => `${n.toFixed(1)}s`; // tool list and readable seconds
  let saved = { stars: {}, plans: {}, at: 0 }; // progress
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.stars && o.plans) saved = o; } catch { /* ignore a broken save */ } // continue where you left off
  let n = Math.min(saved.at || 0, 5), items = [], mode = "plan", hold = "camera", select = null, cursor = null, hint = false; // planning state
  let sim = null, orders = [], pace = 1, base = null, size = 40, bank = 0, before = 0, sound = null, heard = 0; // night state
  const night = () => E.NIGHTS[n]; // tonight
  let hush = 0; const say = (t) => { $("say").textContent = t; clearTimeout(hush); if (t) hush = setTimeout(() => { $("say").textContent = ""; }, 2600); }; // short message
  const save = () => { saved.at = n; saved.plans[night().id] = items; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode */ } }; // remember progress
  const open = (i) => i === 0 || saved.stars[E.NIGHTS[i - 1].id] > 0; // beat one night to unlock the next

  function beep(f, len, type = "sine", v = 0.06) { // tiny sound effects
    if (!sound) return; const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(sound.destination); o.start(t); o.stop(t + len); // one short note
  } // end of beep

  function fit() { // match the drawing to the screen
    const px = Math.round((map.clientWidth * Math.min(devicePixelRatio || 1, 2)) / 14); if (!px) return; // sharp but not wasteful
    size = px; map.width = 14 * px; map.height = 12 * px; base = A.building(night(), px); paint(); // redraw the building
  } // end of fit
  function paint() { if (base) A.scene(pen, size, { night: night(), items, sim, base, reveal: mode === "report" || mode === "replay", select: mode === "plan" ? select : null, cursor, t: performance.now() / 1000, still, good: mode === "plan" && hold === "lock" ? E.each(night(), "DWE").filter((p) => !items.some((i) => i.x === p.x && i.y === p.y)) : null }); } // one frame

  function drawNights() { $("nights").innerHTML = E.NIGHTS.map((q, i) => `<button data-night="${i}" aria-current="${i === n}" aria-label="Night ${i + 1}, ${q.name}, ${saved.stars[q.id] || 0} stars" ${open(i) ? "" : "disabled"}>${i + 1}<small aria-hidden="true">${"★".repeat(saved.stars[q.id] || 0)}</small></button>`).join(""); } // level picker

  function drawPanel() { // the side panel for each stage
    const q = night(), left = q.budget - E.spent(items), p = $("panel"); // useful facts
    $("hud").hidden = mode === "plan"; $("floor").classList.toggle("alarm", Boolean(sim && sim.alarm >= 0)); $("floor").classList.toggle("safe", Boolean(sim && sim.over && sim.over.won)); // readout
    if (mode === "plan") { // designing
      const who = q.thieves.length > 1 ? "The Twins" : q.thieves[0].name.replace(/^t/, "T"), kinds = q.thieves[0].kind, tip = select ? `<strong>${E.TOOLS[select.k].name} selected.</strong> ${E.TOOLS[select.k].turn ? "Turn it, or remove it for a full refund." : "Remove it for a full refund."}` : `<strong>${E.TOOLS[hold].job}.</strong> ${E.TOOLS[hold].tip}`; // text
      p.innerHTML = `<h2>${q.name}</h2><p class="who">${who}, ${kinds.toLowerCase()}</p><p class="intel">${q.intel} Police need ${q.police} seconds.</p>
        <div class="money"><span><b>$${left}K</b> left</span><span>${q.guards === 1 ? "1 guard" : `${q.guards} guards`} on shift</span></div>
        <div id="tools">${NAMES.map((k) => `<button data-tool="${k}" aria-pressed="${!select && hold === k}" aria-disabled="${E.TOOLS[k].cost > left}"><canvas width="76" height="76" data-icon="${k}"></canvas>${E.TOOLS[k].name}<small>$${E.TOOLS[k].cost}K</small></button>`).join("")}</div>
        <p class="tip">${tip}</p><div class="row"><button data-act="turn" ${select && E.TOOLS[select.k].turn ? "" : "disabled"}>Turn</button><button data-act="remove" ${select ? "" : "disabled"}>Remove</button><button data-act="clear" ${items.length ? "" : "disabled"}>Clear all</button><button class="quiet" data-act="hint">${hint ? "Hide hint" : "Hint"}</button></div>
        ${hint ? `<p class="hint">${q.hint}</p>` : ""}<button class="main" data-act="start">Lights out</button>`; // the designer
      for (const v of p.querySelectorAll("[data-icon]")) A.tool(v.getContext("2d"), v.dataset.icon, 38, v.dataset.icon === "guard" ? 44 : 38, 66, 0, {}); // little pictures
    } else if (mode === "live") { // the night itself
      p.innerHTML = `<h2>The night is live</h2><p class="intel">You only see the thief when a camera or flashlight does. <strong>${items.some((i) => i.k === "guard") ? "Tap the map to send your nearest guard." : "You have no guard to send tonight."}</strong></p><div class="row" style="margin-top:14px"><button data-act="seal" ${sim.sealed ? "disabled" : ""}>${sim.sealed ? "Doors sealed" : "Seal inner doors (once)"}</button><button data-act="pace">${pace === 1 ? "Speed up" : "Normal speed"}</button></div><ul class="log" id="log"></ul><button class="quiet" data-act="back">Stop and change the plan</button>`; drawLog(); // live controls
    } else { // the report
      const o = sim.over || {}, star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.4 6.7L12 17.4l-6.1 3.4 1.4-6.7-5-4.6 6.8-.8z"/></svg>'; // result and icon
      if (mode === "replay") { p.innerHTML = `<h2>What really happened</h2><p class="intel">This is the same night with the thief always visible.</p><ul class="log" id="log"></ul><button class="main" data-act="report">Skip to the report</button>`; drawLog(); return; } // watching again
      const total = Math.max(o.end, 1), wide = (v) => `${Math.max(1, (100 * v) / total)}%`, got = [o.won, o.won && !o.touched, o.won && o.used.length >= 3], text = ["The art is safe", "Nobody touched it", `Three kinds of tools did something (${o.used.length} did)`]; // the numbers
      const title = !o.won ? (o.lost > 1 ? "Both paintings are gone" : "The painting is gone") : sim.thieves.some((t) => t.caught) ? "Caught" : "Scared off"; // headline
      p.innerHTML = `<h2 class="verdict">${title}</h2><ul class="stars">${text.map((t, i) => `<li class="${got[i] ? "got" : ""}">${star}${t}</li>`).join("")}</ul>
        <div class="race"><div>${o.detect === null ? "You never noticed" : `You noticed after ${sec(o.detect)}`}<i class="see" style="width:${wide(o.detect === null ? total : o.detect)}${o.detect === null ? ";opacity:.3" : ""}"></i></div>${o.detect === null ? "" : `<div>${o.won ? "You had it handled" : "They were gone"} ${sec(o.end - o.detect)} later<i class="${o.won ? "act" : "thief"}" style="width:${wide(o.end - o.detect)}"></i></div>`}</div>
        <p class="lesson">${!o.won && o.detect === null ? "Nothing noticed them. You cannot respond to what you cannot see." : !o.won ? "You saw it, but could not act in time. Notice earlier, or slow them down after the alarm." : q.lesson}</p><ul class="log" id="log"></ul>
        <div class="row"><button data-act="watch">Watch the replay</button><button data-act="back">Change the plan</button><button class="quiet" data-act="copy">Copy result</button></div>${o.won && n < 5 ? '<button class="main" data-act="next">Next night</button>' : o.won ? '<p class="hint">That was the last night. Go back for three stars on every floor.</p>' : '<button class="main" data-act="back">Try again</button>'}`; drawLog(); // the report
    } // end of stages
  } // end of drawPanel

  function drawLog() { const l = $("log"); if (!l || !sim) return; const secret = mode === "live", show = sim.events.filter((e) => !secret || ["alarm", "caught", "seal", "exit"].includes(e.kind)); l.innerHTML = show.map((e) => `<li class="${e.kind}"><span>${sec(e.at)}</span>${e.text}</li>`).join("") || "<li><span></span>All quiet</li>"; l.scrollTop = l.scrollHeight; } // what is known so far

  function load(i) { n = i; items = (saved.plans[night().id] || []).filter((q) => E.TOOLS[q.k] && E.TOOLS[q.k].on.includes(E.cell(night(), q.x, q.y))); if (E.spent(items) > night().budget) items = []; mode = "plan"; sim = null; select = null; hint = false; say(""); drawNights(); drawPanel(); fit(); } // open a night

  function begin(replay) { // turn off the lights
    if (!replay) orders = []; sim = E.prepare(night(), items); mode = replay ? "replay" : "live"; pace = replay ? 2 : 1; bank = 0; heard = 0; before = performance.now(); select = null; say(""); drawPanel(); // reset
    if (innerWidth <= 820) $("floor").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); requestAnimationFrame(frame); // watch the map
  } // end of begin

  let given = 0; // orders already repeated during a replay
  function frame(now) { // about sixty times a second
    if (mode !== "live" && mode !== "replay") return; // not running
    bank += Math.min(0.1, (now - before) / 1000) * pace; before = now; // real time since the last frame
    while (bank >= E.DT && !sim.over) { if (mode === "replay") { if (sim.time < E.DT) given = 0; while (given < orders.length && orders[given].at <= sim.time + 1e-9) E.command(sim, orders[given++]); } E.step(sim); bank -= E.DT; } // fixed steps keep every replay identical
    if (sim.events.length !== heard) { for (const e of sim.events.slice(heard)) { if (e.kind === "alarm") { beep(660, 0.25, "square", 0.04); setTimeout(() => beep(520, 0.3, "square", 0.04), 260); drawPanel(); say(e.text); } if (e.kind === "caught") { beep(523, 0.15); setTimeout(() => beep(784, 0.35), 130); } if (e.kind === "exit") beep(170, 0.6, "sawtooth", 0.05); } heard = sim.events.length; drawLog(); } // react to news
    $("clock").textContent = `${sim.time.toFixed(1)} seconds`; $("state").textContent = sim.alarm < 0 ? (sim.suspicion > 5 ? "Something moved" : "All quiet") : `Police in ${Math.max(0, night().police + sim.slow - (sim.time - sim.alarm)).toFixed(0)}`; $("sus").style.width = `${sim.alarm < 0 ? sim.suspicion : 100}%`; paint(); // readout and picture
    if (sim.over) { const was = mode; setTimeout(() => { if (mode === was && sim && sim.over) finish(was); }, still ? 200 : 900); return; } // a short pause before the report
    requestAnimationFrame(frame); // keep going
  } // end of frame

  function finish(was) { mode = "report"; if (was === "live") { const id = night().id; saved.stars[id] = Math.max(saved.stars[id] || 0, sim.over.stars); save(); drawNights(); } $("state").textContent = sim.over.won ? "The art is safe" : "The art is gone"; drawPanel(); paint(); if (innerWidth <= 820) $("panel").scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }); } // show the report

  function act(x, y) { // a tap or Enter on one tile
    if (mode === "live") { const c = { type: "send", x, y, at: sim.time }; if (E.command(sim, c)) { orders.push(c); say("Guard on the way."); beep(440, 0.08); } else say(sim.guards.length ? "Your guard is busy. Try again in a moment." : "No guard is on shift."); return; } // live order
    if (mode !== "plan") return; // only while planning
    const here = items.find((i) => i.x === x && i.y === y); // is something there
    if (here) { if (select === here && E.TOOLS[here.k].turn) turn(); else select = here; say(""); } // choose it, or turn it
    else { const why = E.canPlace(night(), items, hold, x, y); if (why) { say(`${why}.`); beep(160, 0.12, "sawtooth", 0.03); select = null; } else { const it = { k: hold, x, y, d: guess(hold, x, y) }; items.push(it); select = E.TOOLS[hold].turn ? it : null; say(""); beep(330, 0.07); save(); } } // place it
    drawPanel(); paint(); // refresh
  } // end of act
  function guess(k, x, y) { // face the most open direction
    if (!E.TOOLS[k].turn) return 0; const far = E.DIRS.map(([dx, dy]) => { let q = 0; while (q < 6 && ".AI".includes(E.cell(night(), x + dx * (q + 1), y + dy * (q + 1)))) q++; return q; }); return far.indexOf(Math.max(...far)); // longest view wins
  } // end of guess
  function turn() { if (select && E.TOOLS[select.k].turn) { select.d = (select.d + 1) % 4; save(); beep(380, 0.05); } } // a quarter turn
  function remove() { if (select) { items.splice(items.indexOf(select), 1); select = null; save(); } } // full refund

  map.addEventListener("click", (e) => { const r = map.getBoundingClientRect(); cursor = null; act(Math.min(13, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 14))), Math.min(11, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * 12)))); }); // mouse and touch
  map.addEventListener("keydown", (e) => { // keyboard play
    const d = { ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowUp: [0, -1] }[e.key]; // direction keys
    if (d) { cursor = cursor ? { x: Math.min(13, Math.max(0, cursor.x + d[0])), y: Math.min(11, Math.max(0, cursor.y + d[1])) } : { x: 6, y: 6 }; const c = E.cell(night(), cursor.x, cursor.y), it = items.find((i) => i.x === cursor.x && i.y === cursor.y); say(`${it ? E.TOOLS[it.k].name : { "#": "Wall", ".": "Floor", D: "Door", W: "Window", E: "Entrance", A: "Painting", I: "Staff room" }[c]}, column ${cursor.x + 1}, row ${cursor.y + 1}`); } // move and describe
    else if ((e.key === "Enter" || e.key === " ") && cursor) act(cursor.x, cursor.y); // place or choose
    else if (e.key.toLowerCase() === "r") { turn(); drawPanel(); } // turn
    else if (e.key === "Delete" || e.key === "Backspace") { remove(); drawPanel(); } // remove
    else return; e.preventDefault(); paint(); // handled
  }); // end of keyboard
  $("panel").addEventListener("click", (e) => { // every panel button
    const b = e.target.closest("button"); if (!b) return; const a = b.dataset.act; // which one
    if (b.dataset.tool) { hold = b.dataset.tool; select = null; say(""); drawPanel(); paint(); document.querySelector(`[data-tool="${hold}"]`).focus({ preventScroll: true }); } // pick a tool
    else if (a === "turn") { turn(); drawPanel(); paint(); } else if (a === "remove") { remove(); drawPanel(); paint(); } // edit
    else if (a === "clear") { items = []; select = null; save(); drawPanel(); paint(); } else if (a === "hint") { hint = !hint; drawPanel(); } // reset or help
    else if (a === "start") begin(false); else if (a === "watch") begin(true); // run
    else if (a === "seal") { const c = { type: "seal", at: sim.time }; if (E.command(sim, c)) orders.push(c); drawPanel(); beep(220, 0.2, "square", 0.04); } // lockdown
    else if (a === "pace") { pace = pace === 1 ? 2.5 : 1; drawPanel(); } // speed
    else if (a === "back") { mode = "plan"; sim = null; say(""); drawPanel(); paint(); } // redesign
    else if (a === "report") { while (!sim.over) { while (given < orders.length && orders[given].at <= sim.time + 1e-9) E.command(sim, orders[given++]); E.step(sim); } finish("replay"); } // skip ahead
    else if (a === "next") { load(n + 1); scrollTo({ top: 0 }); } // onward
    else if (a === "copy") { const o = sim.over, link = location.hostname.endsWith("github.io") ? ` ${location.origin}${location.pathname}` : "", t = `Heist in Reverse, night ${n + 1}: ${o.won ? `I stopped ${night().thieves.length > 1 ? "the Twins" : night().thieves[0].name} with ${o.stars} of 3 stars` : `${night().thieves.length > 1 ? "the Twins" : night().thieves[0].name} robbed me in ${sec(o.end)}`}. Can you design a safer museum?${link}`; navigator.clipboard.writeText(t).then(() => say("Copied."), () => say(t)); } // share
  }); // end of panel
  $("nights").addEventListener("click", (e) => { const b = e.target.closest("[data-night]"); if (b && !b.disabled) load(Number(b.dataset.night)); }); // change night
  $("sound").addEventListener("click", () => { if (sound) { sound.close(); sound = null; } else sound = new (window.AudioContext || window.webkitAudioContext)(); $("sound").textContent = sound ? "Sound on" : "Sound off"; $("sound").setAttribute("aria-pressed", String(Boolean(sound))); beep(520, 0.1); }); // sound switch
  const watcher = new ResizeObserver(fit); watcher.observe(map); // stay sharp when the window changes
  if (!open(n)) n = 0; load(n); // first picture
} // end of file

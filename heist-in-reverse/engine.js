// Heist in Reverse: the simulation. Same layout and same commands always give the same night.
(function (root) { // keep names private
  "use strict"; // catch silent mistakes
  const inNode = typeof module !== "undefined" && module.exports; // true during tests
  const { TOOLS, NIGHTS } = inNode ? require("./content.js") : root.HeistContent; // load the data
  const DT = 1 / 20; // twenty steps a second
  const LOCK = 5, RELOCK = 3; // seconds to pick a lock, and the lockdown version
  const CAM = { range: 4.6, half: 0.66, rate: 58 }; // camera reach, half angle and how fast suspicion grows
  const EYES = { range: 2.8, half: 0.7 }; // what a guard's flashlight covers
  const WALK = 1.1, CHASE = 2.1, GRAB = 1.6, FADE = 7, LIMIT = 100; // guard speeds, time to lift art, calming down, longest night
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // right, down, left, up

  const cell = (n, x, y) => (n.map[y] && n.map[y][x]) || "#"; // read the floor plan
  const solid = (c) => c === "#"; // walls stop everyone
  const key = (x, y) => y * 14 + x; // one number per tile
  const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y); // straight distance
  const tile = (p) => [Math.round(p.x), Math.round(p.y)]; // the tile under someone

  function rng(a) { a >>>= 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } // seeded randomness

  // Can someone at a see b? Walls and closed doors block the view.
  function clear(n, a, b) { // walk along the line in small steps
    const d = near(a, b), steps = Math.ceil(d / 0.2), [ax, ay] = tile(a), [bx, by] = tile(b); // how far and between which tiles
    for (let i = 1; i < steps; i++) { // each step
      const x = Math.round(a.x + ((b.x - a.x) * i) / steps), y = Math.round(a.y + ((b.y - a.y) * i) / steps); // the tile here
      if ((x === ax && y === ay) || (x === bx && y === by)) continue; // ignore both ends
      if ("#DWE".includes(cell(n, x, y))) return false; // blocked
    } // end of steps
    return true; // nothing in the way
  } // end of clear

  function inCone(n, eye, angle, spec, p) { // is a point inside a cone of vision
    const d = near(eye, p); // how far
    if (d > spec.range) return false; // too far
    if (d < 0.6) return true; // right on top
    let turn = Math.atan2(p.y - eye.y, p.x - eye.x) - angle; // how far off center
    turn = Math.atan2(Math.sin(turn), Math.cos(turn)); // keep it between minus pi and pi
    return Math.abs(turn) <= spec.half && clear(n, eye, p); // inside and visible
  } // end of inCone

  const angleOf = (d) => Math.atan2(DIRS[d][1], DIRS[d][0]); // direction number to angle

  function canPlace(night, items, k, x, y) { // may this tool go here
    const c = cell(night, x, y); // the tile
    if (!TOOLS[k].on.includes(c)) return k === "lock" ? "Locks go on doors, windows and entrances" : "That does not fit there"; // wrong kind of tile
    if (items.some((i) => i.x === x && i.y === y)) return "Something is already there"; // one per tile
    if (k === "decoy" && items.some((i) => i.k === "decoy")) return "One decoy a night. Two would look silly"; // keep it special
    if (k === "guard" && items.filter((i) => i.k === "guard").length >= night.guards) return night.guards === 1 ? "Only one guard is on shift tonight" : `Only ${night.guards} guards are on shift tonight`; // staff are limited
    if (spent(items) + TOOLS[k].cost > night.budget) return "Not enough budget"; // too expensive
    return ""; // empty means yes
  } // end of canPlace
  const spent = (items) => items.reduce((t, i) => t + TOOLS[i.k].cost, 0); // money used

  function beat(night, item) { // the line a guard walks
    const [dx, dy] = DIRS[item.d || 0], ends = [-1, 1].map((s) => { let x = item.x, y = item.y; while (".AI".includes(cell(night, x + dx * s, y + dy * s)) && Math.abs(x + dx * s - item.x) + Math.abs(y + dy * s - item.y) <= 4) { x += dx * s; y += dy * s; } return { x, y }; }); // walk until something stops you
    return ends; // two ends
  } // end of beat

  // Cheapest route by time and fear. Returns costs and a way to rebuild the path.
  function routes(sim, t, starts) { // Dijkstra over the whole floor
    const n = sim.night, dist = new Array(168).fill(Infinity), from = new Array(168).fill(-1), open = []; // empty results
    for (const s of starts) { const k = key(s.x, s.y), c = s.cost || 0; if (c < dist[k]) { dist[k] = c; open.push(k); } } // begin here
    while (open.length) { // until every tile is settled
      let b = 0; for (let i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[b]]) b = i; // cheapest first
      const k = open.splice(b, 1)[0], x = k % 14, y = (k - x) / 14; // take it out
      for (const [dx, dy] of DIRS) { // look around
        const nx = x + dx, ny = y + dy; if (solid(cell(n, nx, ny))) continue; // walls
        const nk = key(nx, ny), c = dist[k] + price(sim, t, nx, ny); // cost to get there
        if (c < dist[nk] - 1e-9) { dist[nk] = c; from[nk] = k; if (!open.includes(nk)) open.push(nk); } // better way found
      } // end of neighbors
    } // end of search
    return { dist, path(x, y) { const p = []; let k = key(x, y); while (k >= 0) { p.unshift({ x: k % 14, y: (k - (k % 14)) / 14 }); k = from[k]; } return p; } }; // costs and paths
  } // end of routes

  function price(sim, t, x, y) { // what one tile costs this thief, in seconds
    const k = key(x, y), fear = t.fear * (sim.alarm >= 0 ? 0.15 : 1); // panic makes people careless
    let c = 1 / (sim.alarm >= 0 ? t.run : t.speed); // time to walk it
    const lock = sim.locks.get(k); if (lock > 0 && (t.known.has(lockIndex(sim, k)) || sim.sealed)) c += lock * t.pick; // locks they know about
    const beam = sim.beams.get(k); if (beam !== undefined && t.known.has(beam)) c += t.disarm || 25; // lasers they know about
    for (const i of t.known) { const cover = sim.cover[i]; if (cover && cover.has(k) && !sim.dark.has(i)) c += fear * cover.get(k); } // places they know are watched
    return c; // total
  } // end of price
  const lockIndex = (sim, k) => sim.lockAt.get(k); // which item is this lock

  function prepare(night, items, seed) { // set up a night
    const sim = { night, items, time: 0, alarm: -1, cause: "", suspicion: 0, locks: new Map(), lockAt: new Map(), beams: new Map(), cover: [], dark: new Set(), guards: [], thieves: [], events: [], noise: [], over: null, sealed: false, slow: 0, used: new Set(), callWait: 0, last: null }; // empty night
    const r = rng(seed || 7); // luck for this night
    items.forEach((it, i) => { // place every tool
      const k = key(it.x, it.y); // its tile
      if (it.k === "lock") { sim.locks.set(k, LOCK); sim.lockAt.set(k, i); } // a lock
      if (it.k === "laser") sim.beams.set(k, i); // a laser
      if (it.k === "camera" || it.k === "guard") { // things that watch
        const m = new Map(); // tiles in view
        if (it.k === "camera") { for (let y = 0; y < 12; y++) for (let x = 0; x < 14; x++) if (!solid(cell(night, x, y)) && inCone(night, it, angleOf(it.d || 0), CAM, { x, y })) m.set(key(x, y), 1); } // the cone
        else { const [a, b] = beat(night, it); for (let y = 0; y < 12; y++) for (let x = 0; x < 14; x++) if (x >= a.x && x <= b.x && y >= a.y && y <= b.y) m.set(key(x, y), 1.4); } // the patrol line
        sim.cover[i] = m; // remember it
      } // end of watchers
      if (it.k === "guard") { const [a, b] = beat(night, it); sim.guards.push({ i, x: it.x, y: it.y, angle: angleOf(it.d || 0), ends: [a, b], next: 1, mode: "walk", path: [], think: 0, hold: 0 }); } // a guard on duty
    }); // end of items
    night.thieves.forEach((def, n) => { // bring in the thieves
      const t = { ...def, n, x: -1, y: -1, in: false, gone: false, caught: false, has: false, path: [], wait: 0, task: null, known: new Set(), trail: [], enter: 1.5 + (def.delay || 0), goal: null }; // a new visitor
      items.forEach((it, i) => { if (r() < def.scout) t.known.add(i); }); // what they learned beforehand
      sim.thieves.push(t); // add them
      if (def.hack) { // turn off the most useful cameras
        const calm = { ...t, fear: 0 }, plan = best(sim, calm); // the route they would like
        const useful = items.map((it, i) => [it.k === "camera" ? plan.path.concat(plan.out).filter((p) => sim.cover[i].has(key(p.x, p.y))).length : -1, i]).filter(([v]) => v >= 0).sort((a, b) => b[0] - a[0]); // cameras in the way
        for (const [, i] of useful.slice(0, def.hack)) sim.dark.add(i); // switch them off
      } // end of hacking
    }); // end of thieves
    return sim; // ready
  } // end of prepare

  const each = (n, chars) => { const a = []; n.map.forEach((row, y) => [...row].forEach((c, x) => { if (chars.includes(c)) a.push({ x, y, c }); })); return a; }; // find tiles by type
  const exits = (sim, t) => each(sim.night, "WE").map((e) => ({ ...e, cost: price(sim, t, e.x, e.y) })); // ways in and out

  function targets(sim, t) { // what this thief wants
    const arts = each(sim.night, "A").filter((a, i) => t.aim === undefined || i === t.aim).filter((a) => !sim.thieves.some((o) => o !== t && o.has && o.goal && o.goal.x === a.x && o.goal.y === a.y)); // real paintings still on the wall
    const fakes = t.fake ? [] : sim.items.map((it, i) => ({ ...it, decoy: i })).filter((it) => it.k === "decoy" && !(t.wise || new Set()).has(it.decoy)); // fakes they believe in
    return arts.concat(fakes); // everything tempting
  } // end of targets

  function best(sim, t) { // choose a target and a complete plan
    const starts = t.in ? [{ x: tile(t)[0], y: tile(t)[1], cost: 0 }] : t.inside ? each(sim.night, "I") : exits(sim, t); // where they begin
    const go = routes(sim, t, starts); let pick = null; // cost to everywhere
    for (const a of targets(sim, t)) { // compare each target
      const back = routes(sim, t, [{ x: a.x, y: a.y, cost: 0 }]), way = exits(sim, t).sort((p, q) => back.dist[key(p.x, p.y)] - back.dist[key(q.x, q.y)])[0]; // the best way out
      const total = go.dist[key(a.x, a.y)] + back.dist[key(way.x, way.y)] - (a.decoy === undefined ? 0 : 3.5); // fakes look easier than they are
      if (!pick || total < pick.total) pick = { total, goal: a, path: go.path(a.x, a.y), out: back.path(way.x, way.y) }; // keep the cheapest
    } // end of targets
    return pick; // the plan
  } // end of best

  function leave(sim, t) { // the quickest way out from here
    const [x, y] = tile(t), go = routes(sim, t, [{ x, y, cost: 0 }]), way = exits(sim, t).sort((p, q) => go.dist[key(p.x, p.y)] - go.dist[key(q.x, q.y)])[0]; // compare exits
    t.path = go.path(way.x, way.y).slice(1); t.goal = t.has ? t.goal : null; t.leaving = true; // set off
    if (!t.path.length) t.path = [{ x: way.x, y: way.y }]; // already standing in it
    return go.dist[key(way.x, way.y)]; // how long it takes
  } // end of leave

  function say(sim, kind, text, t) { sim.events.push({ at: sim.time, kind, text: text[0].toUpperCase() + text.slice(1), x: t ? t.x : null, y: t ? t.y : null, n: t ? t.n : null }); } // write in the log
  const ping = (sim, x, y, r) => sim.noise.push({ x, y, r, at: sim.time }); // a sound the player can see

  function raise(sim, why, t) { // the alarm goes off
    if (sim.alarm >= 0) { if (t) sim.last = { x: t.x, y: t.y }; return; } // already ringing
    sim.alarm = sim.time; sim.cause = why; sim.last = t ? { x: t.x, y: t.y } : sim.last; // note when, why and where
    say(sim, "alarm", why, t); // write it down
    for (const o of sim.thieves) if (o.in && !o.gone && !o.caught && !o.quiet) react(sim, o); // everyone reacts
  } // end of raise

  function react(sim, t) { // carry on or run
    t.wait = t.task === "grab" ? t.wait : 0; if (t.task !== "grab") t.task = null; // finish lifting the art, drop anything else
    if (t.has) { leave(sim, t); return; } // already holding it
    const plan = best(sim, t), left = sim.night.police - (sim.time - sim.alarm); // time until the police
    if (plan && plan.total < left * t.nerve) { t.goal = plan.goal; t.path = plan.path.slice(1); t.leaving = false; } // brave enough
    else { if (t.task === "grab") { t.task = null; t.wait = 0; } say(sim, "flee", `${t.name} gives up and runs`, t); leave(sim, t); } // not today
  } // end of react

  function command(sim, c) { // live orders from the player
    if (sim.over) return false; // too late
    if (c.type === "send") { // send the nearest free guard to look
      const g = sim.guards.filter((q) => q.mode !== "chase").sort((a, b) => near(a, c) - near(b, c))[0]; // who is closest
      if (!g || sim.callWait > 0 || solid(cell(sim.night, c.x, c.y))) return false; // nobody available
      g.mode = "look"; g.path = steps(sim, g, c); g.hold = 3; sim.callWait = 4; return true; // on the way
    } // end of send
    if (c.type === "seal" && !sim.sealed) { // lock every inner door for a moment
      sim.sealed = true; for (const d of each(sim.night, "D")) { const k = key(d.x, d.y); if (!((sim.locks.get(k) || 0) >= RELOCK)) sim.locks.set(k, RELOCK); } // new delays everywhere
      say(sim, "seal", "You locked every inner door"); for (const t of sim.thieves) if (t.in && !t.gone && !t.caught && !t.wait) (t.leaving ? leave(sim, t) : replan(sim, t)); return true; // thieves must think again
    } // end of seal
    return false; // unknown order
  } // end of command

  function steps(sim, a, b) { // shortest walk for a guard, who has all the keys
    const n = sim.night, [ax, ay] = tile(a), [bx, by] = tile(b), from = new Map([[key(ax, ay), -1]]), q = [[ax, ay]]; // breadth first search
    while (q.length) { const [x, y] = q.shift(); if (x === bx && y === by) break; for (const [dx, dy] of DIRS) { const k = key(x + dx, y + dy); if (!solid(cell(n, x + dx, y + dy)) && !from.has(k)) { from.set(k, key(x, y)); q.push([x + dx, y + dy]); } } } // spread out
    const p = []; let k = key(bx, by); while (k >= 0 && from.has(k)) { p.unshift({ x: k % 14, y: (k - (k % 14)) / 14 }); k = from.get(k); } return p.slice(1); // rebuild the walk
  } // end of steps

  function move(o, speed) { // walk along a path for one step
    let left = speed * DT; // distance available
    while (left > 0 && o.path.length) { const p = o.path[0], d = near(o, p); if (d > 0.01) o.angle = Math.atan2(p.y - o.y, p.x - o.x); if (d <= left) { o.x = p.x; o.y = p.y; left -= d; o.path.shift(); return p; } o.x += ((p.x - o.x) / d) * left; o.y += ((p.y - o.y) / d) * left; left = 0; } // go toward the next tile
    return null; // still between tiles
  } // end of move

  function replan(sim, t) { const p = best(sim, t); if (p) { t.goal = p.goal; t.path = p.path.slice(1); } } // think again

  function watched(sim, t) { // who can see this thief right now
    const seen = { cams: [], guard: null }; // nobody yet
    if (!t.in || t.gone || t.caught) return seen; // not here
    sim.items.forEach((it, i) => { if (it.k === "camera" && !sim.dark.has(i) && inCone(sim.night, it, angleOf(it.d || 0), CAM, t)) seen.cams.push(i); }); // cameras
    seen.guard = sim.guards.find((g) => inCone(sim.night, g, g.angle, EYES, t)) || null; // flashlights
    return seen; // everyone watching
  } // end of watched

  function thiefStep(sim, t) { // one moment in a thief's life
    if (t.gone || t.caught) return; // finished
    if (!t.in) { // still outside
      if (sim.time < t.enter) return; // waiting for the right moment
      const plan = best(sim, t); t.goal = plan.goal; const s = plan.path[0]; // choose a way in
      t.x = s.x; t.y = s.y; t.in = true; t.path = plan.path.slice(1); t.angle = 0; // step up to it
      say(sim, "enter", t.inside ? `${t.name} starts from the staff room` : `${t.name} arrives at ${cell(sim.night, s.x, s.y) === "W" ? "a window" : "the main entrance"}`, t); // write it down
      block(sim, t, s); return; // is it locked
    } // end of entry
    if (!t.trail.length || near(t.trail[t.trail.length - 1], t) > 0.3) t.trail.push({ x: t.x, y: t.y, at: sim.time }); // leave a trail for the report
    if (t.wait > 0) { // busy with something
      t.wait -= DT; if (t.task === "pick" && Math.floor(t.wait * 2) !== Math.floor((t.wait + DT) * 2)) ping(sim, t.x, t.y, 1.2); // picking makes small sounds
      if (t.wait > 0) return; // not finished
      const k = t.at; // the tile being worked on
      if (t.task === "pick") { sim.locks.set(k, 0); say(sim, "pick", `${t.name} gets through a lock`, t); } // open
      if (t.task === "disarm") { sim.beams.delete(k); say(sim, "disarm", `${t.name} switches off a laser`, t); } // off
      if (t.task === "grab") { // the art comes off the wall
        t.task = null; // done
        if (t.goal.decoy !== undefined) { t.wise = (t.wise || new Set()).add(t.goal.decoy); sim.used.add("decoy"); say(sim, "decoy", `${t.name} grabs the decoy`, t); if (sim.alarm < 0) { sim.alarm = sim.time; sim.slow = 5; sim.cause = "The decoy called the police"; sim.last = { x: t.x, y: t.y }; } const p = best(sim, t); if (p) { t.goal = p.goal; t.path = p.path.slice(1); } return; } // fooled, and still unaware
        t.has = true; say(sim, "grab", `${t.name} takes the painting`, t); leave(sim, t); return; // now get out
      } // end of grab
      t.task = null; return; // carry on next step
    } // end of waiting
    if (!t.path.length) { // arrived somewhere
      if (t.leaving) { t.gone = true; say(sim, "exit", t.has ? `${t.name} escapes with the painting` : `${t.name} leaves with nothing`, t); return; } // out the door
      if (t.goal && near(t, t.goal) < 0.1) { t.task = "grab"; t.wait = GRAB; return; } // lift it
      replan(sim, t); if (!t.path.length && !(t.goal && near(t, t.goal) < 0.1)) { t.leaving = true; leave(sim, t); } return; // think again
    } // end of arrival
    if (sim.alarm < 0 && t.scout >= 0.6 && !(t.inside && !t.has) && (t.hid || 0) < 6) { // experts wait for a guard to pass
      const q = t.path[0], g = sim.guards.find((o) => near(o, t) < 3.2 && near(o, q) < near(o, t) + 0.05 && clear(sim.night, o, t)); // someone close and in the way
      if (g) { t.hid = (t.hid || 0) + DT; t.hiding = true; return; } // hold your breath
    } // end of waiting
    t.hiding = false; // move again
    const p = t.path[0]; if (near(t, p) > 0.9 && block(sim, t, p)) return; // something in the way
    const hit = move(t, sim.alarm >= 0 && !t.unaware ? t.run : t.speed); // walk
    if (hit) { const b = sim.beams.get(key(hit.x, hit.y)); if (b !== undefined) { sim.beams.delete(key(hit.x, hit.y)); sim.used.add("laser"); ping(sim, hit.x, hit.y, 3); raise(sim, `${t.name} crossed a laser`, t); } } // tripped it
  } // end of thiefStep

  function block(sim, t, p) { // locks and lasers on the next tile
    const k = key(p.x, p.y), lock = sim.locks.get(k), beam = sim.beams.get(k); // what is there
    if (lock > 0) { t.known.add(lockIndex(sim, k)); const s = lock * t.pick; if (sim.lockAt.has(k) && s >= 0.05) sim.used.add("lock"); if (s < 0.05) { sim.locks.set(k, 0); return false; } t.task = "pick"; t.wait = s; t.at = k; if (t.pick < 0.6) { ping(sim, p.x, p.y, 4); sim.suspicion = Math.min(99, sim.suspicion + 25); } return true; } // smashing is loud
    if (beam !== undefined && t.known.has(beam) && t.disarm && sim.alarm < 0) { sim.used.add("laser"); t.task = "disarm"; t.wait = t.disarm; t.at = k; return true; } // work on it
    return false; // the way is open
  } // end of block

  function guardStep(sim, g) { // one moment in a guard's shift
    const live = sim.thieves.filter((t) => t.in && !t.gone && !t.caught), seen = live.filter((t) => sim.eyes[t.n].guard || (sim.alarm >= 0 && sim.eyes[t.n].cams.length)); // who is visible to the team
    g.think -= DT; // time to think again
    if (sim.alarm >= 0 && g.think <= 0) { // hunting
      g.think = 0.3; const prey = seen.sort((a, b) => near(a, g) - near(b, g))[0]; // the closest one in view
      if (prey) { sim.last = { x: prey.x, y: prey.y }; g.mode = "chase"; g.path = steps(sim, g, prey); if (!g.path.length) g.path = [{ x: prey.x, y: prey.y }]; } // go
      else if (g.mode !== "chase" && g.mode !== "look" && sim.last) { g.mode = "chase"; g.path = steps(sim, g, sim.last); } // go to the last sighting
      else if (g.mode === "chase" && !g.path.length) { const door = each(sim.night, "WE").sort((a, b) => near(a, sim.last || g) - near(b, sim.last || g))[g.i % 2]; g.path = steps(sim, g, door); if (!g.path.length) g.angle += 0.9; } // lost them, so cover an exit
    } // end of hunting
    if (g.mode === "walk") { if (!g.path.length) { g.next = 1 - g.next; const e = g.ends[g.next]; g.path = near(e, g) > 0.1 ? steps(sim, g, e) : []; if (!g.path.length) g.angle += DT * 1.2; } move(g, WALK); } // patrol, or look around in a tiny space
    else if (g.mode === "look") { if (g.path.length) move(g, CHASE * 0.85); else { g.hold -= DT; g.angle += DT * 2.4; if (g.hold <= 0) g.mode = "walk"; } } // check a noise
    else move(g, CHASE); // run
    for (const t of live) if (near(g, t) < 0.75 && !(t.inside && !t.has && sim.alarm < 0) && clear(sim.night, g, t)) { t.caught = true; sim.used.add("guard"); say(sim, "caught", `A guard catches ${t.name}`, t); if (sim.alarm < 0) raise(sim, "A guard found someone", t); } // got them
  } // end of guardStep

  function step(sim) { // move the whole night forward
    if (sim.over) return sim; // finished
    sim.time += DT; sim.callWait = Math.max(0, sim.callWait - DT); // time passes
    for (const t of sim.thieves) thiefStep(sim, t); // thieves act
    sim.eyes = sim.thieves.map((t) => watched(sim, t)); // who sees whom
    let hot = 0; // cameras with something suspicious
    for (const t of sim.thieves) { // check each thief
      const e = sim.eyes[t.n], trusted = t.inside && !t.has && sim.alarm < 0; // a badge fools people until the art moves or an alarm rings
      if (e.guard && !trusted && sim.alarm < 0) raise(sim, `A guard spotted ${t.name}`, t); // shouted
      if (e.guard && !trusted) sim.used.add("guard"); // a guard mattered
      if (e.cams.length && !trusted) { sim.used.add("camera"); hot += e.cams.length; for (const i of e.cams) if (!t.known.has(i)) { t.known.add(i); if (sim.alarm < 0 && !t.wait && t.fear) (t.leaving ? leave(sim, t) : replan(sim, t)); } } // noticed the camera too
    } // end of thieves
    sim.suspicion = Math.max(0, Math.min(100, sim.suspicion + (hot ? CAM.rate * Math.min(2, hot) : -FADE) * DT)); // the meter moves
    if (sim.suspicion >= 100 && sim.alarm < 0) raise(sim, "A camera raised the alarm", sim.thieves.find((t) => sim.eyes[t.n].cams.length)); // enough
    for (const g of sim.guards) guardStep(sim, g); // guards act
    if (sim.alarm >= 0 && sim.time - sim.alarm >= sim.night.police + sim.slow) for (const t of sim.thieves) if (!t.gone && !t.caught) { if (!t.in) t.gone = true; else { t.caught = true; say(sim, "caught", `The police seal the building with ${t.name} inside`, t); } } // time is up
    if (sim.time > LIMIT) for (const t of sim.thieves) if (!t.gone && !t.caught) t.gone = true; // morning comes
    if (sim.thieves.every((t) => t.gone || t.caught)) finish(sim); // everyone is accounted for
    return sim; // one step later
  } // end of step

  function finish(sim) { // work out the result
    const lost = sim.thieves.filter((t) => t.gone && t.has).length, touched = sim.thieves.some((t) => t.has), left = sim.night.budget - spent(sim.items); // the damage
    const won = lost === 0, stars = won ? 1 + (touched ? 0 : 1) + (sim.used.size >= 3 ? 1 : 0) : 0; // safe, untouched and layered
    const first = Math.min(...sim.thieves.map((t) => (t.trail[0] ? t.trail[0].at : Infinity))); // when it began
    sim.over = { won, lost, touched, stars, left, used: [...sim.used], began: first, detect: sim.alarm >= 0 ? sim.alarm - first : null, end: sim.time - first }; // facts for the report
  } // end of finish

  function play(night, items, commands = [], seed = 7) { // run a whole night at once
    const sim = prepare(night, items, seed); sim.eyes = sim.thieves.map(() => ({ cams: [], guard: null })); let i = 0; // fresh night
    while (!sim.over) { while (i < commands.length && commands[i].at <= sim.time + 1e-9) command(sim, commands[i++]); step(sim); } return sim; // until it ends
  } // end of play

  const api = { TOOLS, NIGHTS, DT, CAM, EYES, DIRS, cell, clear, inCone, angleOf, canPlace, spent, beat, prepare(n, i, s) { const sim = prepare(n, i, s); sim.eyes = sim.thieves.map(() => ({ cams: [], guard: null })); return sim; }, step, command, play, each, rng, near }; // public rules
  if (inNode) module.exports = api; // share with Node
  else root.HeistEngine = api; // share with the browser
})(typeof self !== "undefined" ? self : this); // work in both places

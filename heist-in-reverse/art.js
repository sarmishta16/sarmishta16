// Heist in Reverse: all drawing. It only reads the simulation and never changes it.
(function (root) { // keep names private
  "use strict"; // catch silent mistakes
  const E = root.HeistEngine, TAU = Math.PI * 2; // rules and a full circle
  const FRAMES = [["#e8505b", "#f9d56e", "#14b1ab"], ["#3d5af1", "#f3f169", "#ff5964"], ["#f08a5d", "#b83b5e", "#6a2c70"], ["#0f9b8e", "#ffe9d6", "#ec5766"]]; // invented abstract paintings

  function round(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); } // rounded box

  function person(c, x, y, s, angle, look) { // someone seen from above and slightly in front
    c.save(); c.translate(x, y); c.scale(s, s); // work in tile units
    c.fillStyle = "#0006"; c.beginPath(); c.ellipse(0.03, 0.3, 0.27, 0.11, 0, 0, TAU); c.fill(); // shadow
    const sway = Math.sin(look.t * 11) * (look.moving ? 0.05 : 0); // walking wobble
    c.fillStyle = look.dark; round(c, -0.15, 0.1 + sway, 0.12, 0.2, 0.05); c.fill(); round(c, 0.03, 0.1 - sway, 0.12, 0.2, 0.05); c.fill(); // legs
    c.fillStyle = look.body; round(c, -0.2, -0.14, 0.4, 0.34, 0.12); c.fill(); // coat
    if (look.stripe) { c.fillStyle = look.stripe; for (const y0 of [-0.06, 0.03, 0.12]) c.fillRect(-0.2, y0, 0.4, 0.035); } // striped jumper
    if (look.badge) { c.fillStyle = "#ffe06e"; c.beginPath(); c.arc(0.09, -0.02, 0.045, 0, TAU); c.fill(); } // badge
    if (look.art) { c.save(); c.translate(0.2, 0.02); c.rotate(0.25); c.fillStyle = "#f4d58a"; c.fillRect(-0.13, -0.15, 0.26, 0.3); FRAMES[look.art - 1].forEach((k, i) => { c.fillStyle = k; c.fillRect(-0.1, -0.12 + i * 0.08, 0.2, 0.08); }); c.restore(); } // stolen painting
    c.fillStyle = look.skin; c.beginPath(); c.arc(0, -0.27, 0.17, 0, TAU); c.fill(); // head
    c.fillStyle = look.hat; c.beginPath(); c.arc(0, -0.31, 0.175, Math.PI, TAU); c.fill(); if (look.cap) { round(c, -0.21 + Math.cos(angle) * 0.05, -0.33, 0.42, 0.06, 0.03); c.fill(); } // hat
    const ex = Math.cos(angle) * 0.06; // eyes follow the direction of travel
    if (look.mask) { c.fillStyle = "#1d1024"; round(c, -0.16, -0.29, 0.32, 0.09, 0.04); c.fill(); } // mask
    c.fillStyle = look.mask ? "#fff" : "#1d1024"; for (const o of [-0.06, 0.06]) { c.beginPath(); c.arc(o + ex, -0.245, 0.026, 0, TAU); c.fill(); } // eyes
    c.restore(); // done
  } // end of person

  const GUARD = { body: "#2f6fd6", dark: "#173a78", skin: "#c98a5c", hat: "#173a78", cap: true, badge: true }; // uniform
  const CROOKS = { inside: { body: "#a98bc0", dark: "#4b355c", skin: "#e0ac82", hat: "#5b3a24", badge: true }, normal: { body: "#f3eef5", stripe: "#1d1024", dark: "#1d1024", skin: "#d99a6c", hat: "#1d1024", mask: true } }; // visitors

  function tool(c, k, x, y, s, d, st = {}) { // draw one placed tool
    c.save(); c.translate(x, y); c.scale(s, s); // work in tile units
    if (k === "lock") { c.strokeStyle = st.open ? "#8d7a96" : "#ffe06e"; c.lineWidth = 0.075; c.beginPath(); c.arc(st.open ? 0.1 : 0, -0.09, 0.13, Math.PI, TAU); c.stroke(); c.fillStyle = st.open ? "#8d7a96" : "#ffc93c"; round(c, -0.2, -0.09, 0.4, 0.31, 0.06); c.fill(); c.fillStyle = "#5a3b00"; c.beginPath(); c.arc(0, 0.04, 0.05, 0, TAU); c.fill(); c.fillRect(-0.02, 0.05, 0.04, 0.09); } // padlock
    if (k === "camera") { c.fillStyle = "#0005"; c.beginPath(); c.arc(0.03, 0.05, 0.25, 0, TAU); c.fill(); c.rotate(E.angleOf(d)); c.fillStyle = st.dark ? "#6b5a74" : "#e9f3f0"; round(c, -0.24, -0.14, 0.38, 0.28, 0.07); c.fill(); c.fillStyle = "#28313a"; round(c, 0.1, -0.1, 0.17, 0.2, 0.04); c.fill(); c.fillStyle = st.dark ? "#3a2c42" : "#7bf2c8"; c.beginPath(); c.arc(0.23, 0, 0.065, 0, TAU); c.fill(); if (!st.dark) { c.fillStyle = "#ff5964"; c.beginPath(); c.arc(-0.15, -0.06, 0.035, 0, TAU); c.fill(); } } // camera
    if (k === "laser") { for (const a of [-1, 1]) { c.fillStyle = "#e9e1ee"; if (st.up) round(c, -0.09, a * 0.42 - 0.07, 0.18, 0.14, 0.04); else round(c, a * 0.42 - 0.07, -0.09, 0.14, 0.18, 0.04); c.fill(); } if (!st.off) { c.lineCap = "round"; for (const [w, a] of [[0.2, 0.25], [0.06, 1]]) { c.globalAlpha = a; c.strokeStyle = "#ff3d6e"; c.lineWidth = w; c.beginPath(); if (st.up) { c.moveTo(0, -0.36); c.lineTo(0, 0.36); } else { c.moveTo(-0.36, 0); c.lineTo(0.36, 0); } c.stroke(); } c.globalAlpha = 1; } } // laser beam
    if (k === "decoy") painting(c, 0, 0, 1, 3, true); // fake painting
    c.restore(); // done
    if (k === "guard") person(c, x, y, s, E.angleOf(d), { ...GUARD, t: 0 }); // guard on duty
  } // end of tool

  function painting(c, x, y, s, n, fake) { // art on an easel stand
    c.save(); c.translate(x, y); c.scale(s, s); // work in tile units
    c.fillStyle = "#0005"; c.beginPath(); c.ellipse(0, 0.36, 0.36, 0.1, 0, 0, TAU); c.fill(); c.fillStyle = "#f4d58a"; c.fillRect(-0.34, -0.38, 0.68, 0.68); c.fillStyle = "#b98a35"; c.fillRect(-0.34, 0.25, 0.68, 0.05); // frame and shadow
    const p = FRAMES[n % 4]; c.fillStyle = p[0]; c.fillRect(-0.27, -0.31, 0.54, 0.54); c.fillStyle = p[1]; c.beginPath(); c.arc(-0.06, -0.08, 0.16, 0, TAU); c.fill(); c.fillStyle = p[2]; c.beginPath(); c.moveTo(-0.27, 0.23); c.lineTo(0.08, -0.12); c.lineTo(0.27, 0.23); c.fill(); // abstract shapes
    if (fake) { c.fillStyle = "#7bf2c8"; c.beginPath(); c.arc(0.3, -0.34, 0.11, 0, TAU); c.fill(); c.fillStyle = "#123"; c.font = "bold 0.17px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("?", 0.3, -0.33); } // the player can tell
    c.restore(); // done
  } // end of painting

  function building(night, s) { // floors and walls never change, so draw them once
    const v = document.createElement("canvas"); v.width = 14 * s; v.height = 12 * s; const c = v.getContext("2d"); // a hidden picture
    c.fillStyle = "#150a1b"; c.fillRect(0, 0, v.width, v.height); // outside
    const at = (x, y) => E.cell(night, x, y); // read the plan
    for (let y = 0; y < 12; y++) for (let x = 0; x < 14; x++) { if (at(x, y) === "#") continue; const X = x * s, Y = y * s; c.fillStyle = (x + y) % 2 ? "#5b3a5f" : "#64416a"; c.fillRect(X, Y, s + 1, s + 1); c.strokeStyle = "#4c2f51"; c.lineWidth = Math.max(1, s * 0.02); c.strokeRect(X, Y, s, s); } // parquet
    for (const a of E.each(night, "A")) { const g = c.createRadialGradient((a.x + 0.5) * s, (a.y + 0.5) * s, 0, (a.x + 0.5) * s, (a.y + 0.5) * s, s * 2.1); g.addColorStop(0, "#ffe9b8aa"); g.addColorStop(1, "#ffe9b800"); c.fillStyle = g; c.fillRect((a.x - 2) * s, (a.y - 2) * s, s * 5, s * 5); } // spotlights
    for (let y = 0; y < 12; y++) for (let x = 0; x < 14; x++) { if (at(x, y) !== "#") continue; const X = x * s, Y = y * s, open = y < 11 && at(x, y + 1) !== "#"; c.fillStyle = "#d9c4de"; c.fillRect(X, Y, s + 1, s + 1); if (open) { c.fillStyle = "#8f6d99"; c.fillRect(X, Y + s * 0.62, s + 1, s * 0.39); c.fillStyle = "#0004"; c.fillRect(X, Y + s, s + 1, s * 0.16); } } // walls with a lit top and a shaded face
    for (const d of E.each(night, "DWE")) { const X = d.x * s, Y = d.y * s, side = at(d.x, d.y - 1) === "#" && at(d.x, d.y + 1) === "#" || (d.x === 0 || d.x === 13); // which way it faces
      if (d.c === "D") { c.fillStyle = "#3d2442"; c.fillRect(X, Y, s, s); c.fillStyle = "#b5683f"; if (side) c.fillRect(X + s * 0.34, Y, s * 0.32, s); else c.fillRect(X, Y + s * 0.34, s, s * 0.32); c.fillStyle = "#ffd98a"; c.beginPath(); c.arc(X + s * (side ? 0.5 : 0.82), Y + s * (side ? 0.82 : 0.5), s * 0.06, 0, TAU); c.fill(); } // wooden door
      if (d.c === "W") { c.fillStyle = "#8f6d99"; c.fillRect(X, Y, s, s); c.fillStyle = "#8fd3ff"; if (side) c.fillRect(X + s * 0.25, Y + s * 0.08, s * 0.5, s * 0.84); else c.fillRect(X + s * 0.08, Y + s * 0.25, s * 0.84, s * 0.5); c.strokeStyle = "#fff"; c.lineWidth = s * 0.05; c.beginPath(); if (side) { c.moveTo(X + s * 0.25, Y + s / 2); c.lineTo(X + s * 0.75, Y + s / 2); } else { c.moveTo(X + s / 2, Y + s * 0.25); c.lineTo(X + s / 2, Y + s * 0.75); } c.stroke(); } // moonlit window
      if (d.c === "E") { c.fillStyle = "#a01f3a"; c.fillRect(X, Y, s, s); c.fillStyle = "#ffd98a"; c.fillRect(X + s * 0.12, Y + s * 0.42, s * 0.76, s * 0.16); } } // main entrance with a red carpet
    return v; // the finished building
  } // end of building

  const cones = new Map(); // remembered light shapes, since rays are slow
  function cone(night, eye, angle, spec) { // points around a beam that stops at walls
    const id = `${night.id}|${eye.x.toFixed(1)}|${eye.y.toFixed(1)}|${angle.toFixed(1)}|${spec.range}`; if (cones.has(id)) return cones.get(id); // drawn before
    const pts = [[eye.x + 0.5, eye.y + 0.5]]; for (let i = 0; i <= 26; i++) { const a = angle - spec.half + (2 * spec.half * i) / 26; let r = 0.3; while (r < spec.range) { const x = Math.round(eye.x + Math.cos(a) * r), y = Math.round(eye.y + Math.sin(a) * r); if ("#DWE".includes(E.cell(night, x, y)) && !(x === Math.round(eye.x) && y === Math.round(eye.y))) break; r += 0.08; } pts.push([eye.x + 0.5 + Math.cos(a) * r, eye.y + 0.5 + Math.sin(a) * r]); } // walk out each ray
    if (cones.size > 900) cones.clear(); cones.set(id, pts); return pts; // keep it for next time
  } // end of cone
  function beam(c, s, pts, spec, color, alpha) { const [x, y] = pts[0], g = c.createRadialGradient(x * s, y * s, 0, x * s, y * s, spec.range * s); g.addColorStop(0, color); g.addColorStop(1, `${color}22`); c.globalAlpha = alpha; c.fillStyle = g; c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a * s, b * s) : c.moveTo(a * s, b * s))); c.fill(); c.globalAlpha = 1; } // paint the light

  function scene(c, s, v) { // draw one frame. v holds everything to show
    const { night, items, sim, reveal, select, cursor, t } = v, mid = (n) => (n + 0.5) * s; // shortcuts
    c.drawImage(v.base, 0, 0); // the building
    items.forEach((it, i) => { if (it.k === "camera" && !(sim && sim.dark.has(i) && sim.time > 1)) beam(c, s, cone(night, it, E.angleOf(it.d || 0), E.CAM), E.CAM, "#7bf2c8", 0.42); }); // camera light
    if (!sim) items.forEach((it) => { if (it.k !== "guard") return; const [a, b] = E.beat(night, it); c.strokeStyle = "#8fc0ff"; c.lineWidth = s * 0.07; c.setLineDash([s * 0.16, s * 0.16]); c.beginPath(); c.moveTo(mid(a.x), mid(a.y)); c.lineTo(mid(b.x), mid(b.y)); c.stroke(); c.setLineDash([]); }); // patrol lines
    if (sim) for (const g of sim.guards) beam(c, s, cone(night, { x: Math.round(g.x * 5) / 5, y: Math.round(g.y * 5) / 5 }, Math.round(g.angle * 10) / 10, E.EYES), E.EYES, "#ffe9a8", 0.6); // flashlights
    E.each(night, "A").forEach((a, i) => { if (!(sim && sim.thieves.some((q) => q.has && q.goal && q.goal.x === a.x && q.goal.y === a.y))) painting(c, mid(a.x), mid(a.y), s * 0.92, i); else { c.strokeStyle = "#f4d58a"; c.setLineDash([s * 0.1, s * 0.1]); c.lineWidth = s * 0.05; c.strokeRect(mid(a.x) - s * 0.3, mid(a.y) - s * 0.3, s * 0.6, s * 0.6); c.setLineDash([]); } }); // paintings or empty spaces
    items.forEach((it, i) => { if (sim && it.k === "guard") return; const k = it.y * 14 + it.x, up = "#D".includes(E.cell(night, it.x, it.y - 1)) && "#D".includes(E.cell(night, it.x, it.y + 1)); tool(c, it.k, mid(it.x), mid(it.y), s * 0.95, it.d || 0, sim ? { open: !(sim.locks.get(k) > 0), off: it.k === "laser" && !sim.beams.has(k), dark: sim.dark.has(i) && sim.time > 1, up } : { up }); }); // tools
    if (sim) { // everything that moves
      for (const n of sim.noise) { const age = sim.time - n.at; if (age < 0 || age > 0.9) continue; c.globalAlpha = 1 - age / 0.9; c.strokeStyle = "#ffe06e"; c.lineWidth = s * 0.06; c.beginPath(); c.arc(mid(n.x), mid(n.y), s * (0.3 + age * n.r), 0, TAU); c.stroke(); c.globalAlpha = 1; } // sounds
      if (reveal) for (const q of sim.thieves) { c.strokeStyle = q.n ? "#ffb02e" : "#ff5964"; c.lineWidth = s * 0.09; c.lineJoin = "round"; c.beginPath(); q.trail.forEach((p, i) => (i ? c.lineTo(mid(p.x), mid(p.y)) : c.moveTo(mid(p.x), mid(p.y)))); c.stroke(); } // their route
      for (const g of sim.guards) person(c, mid(g.x), mid(g.y), s, g.angle, { ...GUARD, t, moving: g.path.length > 0 }); // guards
      for (const q of sim.thieves) { // thieves
        if (!q.in || q.gone) continue; const e = sim.eyes[q.n], seen = e.cams.length || e.guard || q.caught; if (seen) q.shown = sim.time; const ghost = !reveal && !seen && sim.time - (q.shown ?? -9) < 1.2; // visible, fading or hidden
        if (!seen && !reveal && !ghost) continue; c.globalAlpha = seen ? 1 : reveal ? 0.85 : 0.35; // how clearly
        person(c, mid(q.x), mid(q.y), s, q.angle || 0, { ...(q.inside ? CROOKS.inside : CROOKS.normal), t, moving: !q.wait && !q.hiding && !q.caught, art: q.has ? (q.aim || 0) + 1 : 0 }); c.globalAlpha = 1; // the thief
        if (q.wait > 0 && q.task !== null) { c.strokeStyle = "#fff"; c.lineWidth = s * 0.08; c.beginPath(); c.arc(mid(q.x), mid(q.y) - s * 0.72, s * 0.13, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, q.wait / 5)); c.stroke(); } // busy
        if (q.caught) { c.strokeStyle = "#7bf2c8"; c.lineWidth = s * 0.09; c.beginPath(); c.arc(mid(q.x), mid(q.y), s * 0.55, 0, TAU); c.stroke(); } // got them
      } // end of thieves
      if (sim.alarm >= 0 && !sim.over) { c.globalAlpha = v.still ? 0.1 : 0.09 + 0.07 * Math.sin(t * 5); c.fillStyle = "#ff2d46"; c.fillRect(0, 0, 14 * s, 12 * s); c.globalAlpha = 1; } // gentle red light, far below flashing limits
    } // end of moving things
    if (select) { c.strokeStyle = "#fff"; c.lineWidth = s * 0.07; round(c, select.x * s + s * 0.04, select.y * s + s * 0.04, s * 0.92, s * 0.92, s * 0.14); c.stroke(); } // chosen tool
    if (v.good) { c.fillStyle = "#7bf2c8"; c.globalAlpha = 0.3; for (const p of v.good) { round(c, p.x * s + s * 0.12, p.y * s + s * 0.12, s * 0.76, s * 0.76, s * 0.16); c.fill(); } c.globalAlpha = 1; } // where a lock can go
    if (cursor) { c.strokeStyle = "#ffe06e"; c.setLineDash([s * 0.14, s * 0.1]); c.lineWidth = s * 0.07; c.strokeRect(cursor.x * s + 2, cursor.y * s + 2, s - 4, s - 4); c.setLineDash([]); } // keyboard position
  } // end of scene

  root.HeistArt = { scene, building, tool }; // public drawing tools
})(self); // run in the browser

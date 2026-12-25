// Rent Is Due: the screen. It reads the rules in engine.js and never changes them.
{ // keep names private
  const E = window.RentEngine, $ = (id) => document.getElementById(id); // rules and lookup
  const KEY = "rent-is-due-v1", LABEL = { e: "Energy", j: "Joy", w: "Work" }; // save name and meter names
  const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]; // day names
  const usd = (n) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US")}`; // friendly money
  let s; // the current month

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: no saving */ } }; // remember progress
  const random = () => 1 + Math.floor(Math.random() * 99998); // a short month number
  const fromLink = () => { const n = Number(location.hash.slice(1)); return Number.isInteger(n) && n > 0 && n < 100000 ? n : 0; }; // a friend's month in the address

  function load() { // continue, join a friend, or start fresh
    const linked = fromLink(); // look at the address first
    try { const old = JSON.parse(localStorage.getItem(KEY)); if (old && E.event(old.now) && Array.isArray(old.receipt) && (!linked || old.seed === linked)) return old; } catch { /* ignore a broken save */ } // only healthy saves
    return E.newGame(linked || random()); // a new lease
  } // end of load

  function drawRoom() { // the apartment tells the story
    const ev = E.event(s.now), has = (x) => s.has.includes(x), rain = ev.scene === "rain", late = s.phase !== "choose"; // what to show
    const sky = rain ? ["#53626d", "#8b989c"] : late ? ["#1d1f45", "#5a4a86"] : E.weekend(s.day) ? ["#6cc3ea", "#ffe3b8"] : ["#8fd0ee", "#fbe6c6"]; // weather and time
    const far = late || rain ? "#2e3054" : "#7d93a8", near = late || rain ? "#1a1c38" : "#56697f", lit = late || rain ? "#ffd667" : "#a9bccb"; // skyline colors
    const towers = [[250, 120, 40], [296, 84, 34], [334, 134, 46], [386, 58, 36], [428, 112, 44], [478, 92, 38], [522, 136, 48]]; // left, top, width
    const city = towers.map(([x, y, w], i) => `<path fill="${i % 2 ? near : far}" d="M${x} 250V${y}h${w}v${250 - y}z"/>${Array.from({ length: 5 }, (_, k) => (i + k * 2 + s.day) % 3 ? `<path fill="${lit}" d="M${x + 7} ${y + 12 + k * 20}h7v9h-7zM${x + w - 15} ${y + 12 + k * 20}h7v9h-7z"/>` : "").join("")}`).join(""); // buildings with changing windows
    const mood = s.j < 25 || s.e < 20 ? "M-9 8q9-9 18 0" : s.j < 50 ? "M-8 5h16" : "M-10 2q10 11 20 0"; // frown, flat or smile
    const eyes = s.e < 30 ? "M-13-7h9M4-7h9" : "M-9-10v6M9-10v6"; // closed or open
    const wilt = s.j < 30 ? 34 : s.j < 55 ? 16 : 0; // the plant shares your feelings
    const left = E.DAYS - s.day; // days until rent
    $("room").innerHTML = `<svg viewBox="0 0 800 330" role="img" aria-label="Your tiny apartment. ${left ? `${left} days until rent` : "Rent is due today"}.">
      <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient><clipPath id="glass"><path d="M236 36h350v206H236z"/></clipPath></defs>
      <path fill="${late ? "#a8543f" : "#d9745a"}" d="M0 0h800v270H0z"/><path fill="${late ? "#8c4334" : "#c4614a"}" d="M640 0h160v270H640z"/><path fill="${late ? "#5d3a2a" : "#8a5a3f"}" d="M0 270h800v60H0z"/><path fill="#00000022" d="M0 270h800v7H0z"/>
      <g clip-path="url(#glass)"><path fill="url(#sky)" d="M236 36h350v206H236z"/>${late ? '<circle cx="280" cy="68" r="15" fill="#fff3cf"/>' : rain ? "" : '<circle cx="548" cy="72" r="20" fill="#fff6d8"/>'}${city}${rain ? `<path stroke="#e6eef0" stroke-width="2.5" d="${Array.from({ length: 26 }, (_, i) => `M${240 + i * 14} ${40 + (i * 47) % 150}l-9 30`).join("")}"/>` : ""}</g>
      <path fill="none" stroke="#fff6e6" stroke-width="11" d="M236 36h350v206H236zM411 36v206M236 139h350"/><path fill="#fff6e6" d="M222 242h378v13H222z"/>
      <g transform="translate(560 240)"><path fill="#e8b04a" d="M-15-22h30l-4 24h-22z"/><g transform="rotate(${wilt})" fill="${wilt > 20 ? "#93894a" : "#2f7d4f"}"><path d="M0-20c-24-8-28-30-26-42 18 6 28 20 26 42zM0-20c24-8 28-30 26-42-18 6-28 20-26 42zM0-20c-9-20-6-42 0-54 6 12 9 34 0 54z"/></g></g>
      <g transform="translate(690 58) rotate(3)"><path fill="#fffdf6" d="M-46-26h92v92h-92z"/><path fill="#d6281a" d="M-46-26h92v24h-92z"/><text text-anchor="middle" y="-8" font-size="15" font-weight="800" fill="#fff" font-family="Inter Tight,Helvetica,Arial">RENT</text><text text-anchor="middle" y="36" font-size="38" font-weight="800" fill="#17150f" font-family="Inter Tight,Helvetica,Arial">${left}</text><text text-anchor="middle" y="56" font-size="13" font-weight="600" fill="#17150f" font-family="Inter Tight,Helvetica,Arial">${left === 1 ? "day left" : "days left"}</text></g>
      <path fill="#6d7f86" d="M640 196h112v74H640z"/><path stroke="#56666c" stroke-width="8" d="M656 200v66M676 200v66M696 200v66M716 200v66M736 200v66"/>
      ${has("couch") ? '<path fill="#1f7a4f" d="M400 212h170q14 0 14 14v52H386v-52q0-14 14-14z"/><path fill="#2b9563" d="M378 240q0-11 11-11t11 11v12h170v-12q0-11 11-11t11 11v50H378z"/><path fill="#17150f" d="M390 290h9v11h-9zM571 290h9v11h-9z"/>' : ""}
      <path fill="#4a2f22" d="M24 214h14v88H24zM316 250h12v52h-12z"/><path fill="#fff6e6" d="M36 244h284v36H36z"/><path fill="#e9dcc0" d="M46 222h72v30H46z"/><path fill="#3167a8" d="M118 238q100-28 204 6v42H118z"/><path fill="#27548c" d="M118 268q100 10 204 0v18H118z"/>
      <g transform="translate(104 212)"><path fill="#3167a8" d="M-30 48q0-32 30-32t34 32z"/><circle r="26" fill="#b9774d"/><path fill="#2a1a14" d="M-27 2q-6-32 27-33 32 1 27 33-6-17-20-19-18 6-34 19z"/><path d="${eyes}${mood}" fill="none" stroke="#17150f" stroke-width="3" stroke-linecap="round"/></g>
      ${has("cat") ? '<g transform="translate(250 226)"><path fill="#e88a2c" d="M-30 20q-6-32 26-32 34 0 34 32z"/><path fill="#e88a2c" d="M-34 0l-2-22 11 8h10l11-8-1 22q-14 14-29 0z"/><path stroke="#17150f" stroke-width="2.5" stroke-linecap="round" fill="none" d="M-27-3h5M-14-3h5M-20 3q2 3 4 0"/><path stroke="#e88a2c" stroke-width="7" stroke-linecap="round" fill="none" d="M28 16q20-2 16-20"/></g>' : ""}
      ${has("umbrella") ? '<path fill="#17150f" d="M612 206l14 80-7 2zM616 206l22 74-9 8z"/><path fill="none" stroke="#17150f" stroke-width="4" d="M614 210v-16q0-9 9-8"/>' : ""}
      ${has("cooked") ? '<path fill="#d6281a" d="M664 172h62v24h-62z"/><path fill="#8f1a10" d="M658 168h74v7h-74z"/><path fill="none" stroke="#fff" stroke-width="3" opacity=".7" d="M680 160q-6-9 0-17t0-15M706 160q-6-9 0-17t0-15"/>' : ""}
      ${ev.scene === "mouse" ? '<g fill="#8d8a86"><path d="M470 292q22-22 44 0z"/><circle cx="511" cy="285" r="6"/><path fill="none" stroke="#8d8a86" stroke-width="3" d="M470 291q-16 3-22-7"/></g>' : ""}
      ${ev.scene === "pay" ? '<g fill="#2f8f5b" stroke="#fffdf6" stroke-width="2"><path d="M430 288l58-10 5 25-58 10z"/><path d="M480 300l58-6 3 25-58 6z"/></g>' : ""}
      ${s.cash < 60 ? '<path fill="#e9c08a" d="M340 296h48v12h-48z"/><path fill="#d6281a" d="M340 296h48v4h-48z"/>' : ""}
    </svg>`; // one small room, many states
  } // end of drawRoom

  function drawStats() { // cash and meters
    const need = E.RENT - s.cash; // distance from rent
    $("stats").innerHTML = `<div class="cash"><b>${usd(s.cash)}</b><span class="${s.debt ? "owe" : ""}">${s.phase === "end" ? "when it ended" : s.debt ? `and you owe the card ${usd(s.debt)} of ${usd(E.CARD)}` : need > 0 ? `${usd(need)} short of rent` : "enough for rent, so far"}</span></div>` + E.METERS.map((m) => `<div class="meter ${s[m] < 25 ? "low" : ""}"><span>${LABEL[m]}</span><div class="bar" role="img" aria-label="${LABEL[m]} ${s[m]} of 100"><i style="width:${s[m]}%"></i></div></div>`).join(""); // four readings
  } // end of drawStats

  function drawTape() { // the receipt
    const lines = s.receipt.map((l) => `<li class="${l.c > 0 ? "in" : ""}"><span>${l.day} ${l.t.replace(/["“”]/g, "").toUpperCase()}</span><span>${l.c > 0 ? "+" : ""}${l.c}</span></li>`).join(""); // one line per day
    const out = s.receipt.filter((l) => l.c < 0).reduce((t, l) => t - l.c, 0), lived = E.LIVING * s.seen.length; // totals
    $("tape").innerHTML = `<h3>NEW YORK, NY</h3><p class="mid">Month no. ${s.seed}<br>Thank you for living here</p><ol>${lines || "<li><span>NOTHING YET. ENJOY IT.</span></li>"}</ol><div class="sum"><span>CHOICES</span><span>${out}</span></div><div class="sum"><span>JUST EXISTING, ${E.LIVING} A DAY</span><span>${lived}</span></div><div class="sum big"><span>SPENT</span><span>$${(out + lived).toLocaleString("en-US")}</span></div><p class="mid" style="margin-top:16px">NO REFUNDS<br>NO EXCHANGES</p>`; // a very honest receipt
  } // end of drawTape

  function morning() { // today's choice
    const ev = E.event(s.now); // what is happening
    return `<p class="day">Day ${s.day}, ${WEEK[(s.day - 1) % 7]}${E.payday(s.day) ? `. ${usd(E.PAY)} just landed` : ""}</p><h2>${ev.t}</h2><p class="story">${ev.s}</p><div class="options">${ev.o.map((o, i) => `<button data-pick="${i}"><span>${o.t}</span><small>${o.c < 0 ? usd(-o.c) : o.c > 0 && !o.bad ? `Earn ${usd(o.c)}` : "Free"}${o.bad ? ", risky" : ""}</small></button>`).join("")}</div>${s.day === 1 ? `<p class="fine">Every day also costs ${usd(E.LIVING)} just to exist. If energy, joy or work hits zero, you are done. So is your credit card at ${usd(E.CARD)}.</p>` : ""}`; // story and buttons
  } // end of morning

  function night() { // what happened
    const l = s.last, moves = [["j", "Joy"], ["e", "Energy"], ["w", "Work"]].map(([k, n]) => [s[k] - l.before[k], n]).filter(([d]) => Math.abs(d) > 1); // visible changes
    return `<p class="day">Day ${s.day}, later${l.gamble ? (l.lucky ? ". It worked" : ". It did not work") : ""}</p><p class="result">${l.out}</p><ul class="moves">${l.c ? `<li class="${l.c > 0 ? "up" : ""}">${l.c > 0 ? "Earned" : "Spent"} ${usd(Math.abs(l.c))}</li>` : ""}${moves.map(([d, n]) => `<li class="${d > 0 ? "up" : d < -7 ? "down" : ""}">${n} ${d > 0 ? "up" : "down"} ${Math.abs(d)}</li>`).join("")}</ul><button class="go" data-act="sleep">${s.over ? "Oh no" : s.day === E.DAYS ? "Face the landlord" : "Go to sleep"}</button>`; // result and next step
  } // end of night

  const ENDINGS = { // seven ways it can go
    paid: () => ["You made rent", `The landlord replied "ok". You have ${usd(s.cash)} left, and it all starts again tomorrow.`], // win
    short: () => [`You are ${usd(s.short)} short`, "The landlord has discovered punctuation. You are moving in with a cousin in a place with no trains."], // not enough money
    card: () => ["Card declined", "It happened in front of people. The machine beeped twice. You could hear someone whisper."], // too much debt
    e: () => ["You fell asleep on the train", "You woke up in Coney Island. It was lovely. You live there now."], // no energy
    j: () => ["The city won", "You saw an ad for a house with a yard and wept. Your bus home leaves at nine."], // no joy
    w: () => ["You have been let go", "The meeting was called \"quick chat\". It was not a chat, but it was quick."], // no job
  }; // end of endings

  function finale() { // the last screen
    const [title, text] = ENDINGS[s.over](), biggest = s.receipt.filter((l) => l.c < 0).sort((a, b) => a.c - b.c)[0]; // how it ended and the worst purchase
    return `<p class="day">${s.over === "paid" ? "Day 30, survived" : `You lasted ${s.day} ${s.day === 1 ? "day" : "days"}`}</p><h2>${title}</h2><p class="story">${text}</p><p class="score" aria-label="Score ${E.score(s)}">${E.score(s)}</p>${biggest ? `<p class="story">Your biggest regret: ${usd(-biggest.c)} on day ${biggest.day}, "${(biggest.did || biggest.t).replace(/["“”]/g, "")}".</p>` : ""}<button class="go" data-act="share">Challenge a friend</button><button class="link" data-act="again">Try this month again</button><p class="fine" id="shared" aria-live="polite">Your friend will get exactly the same month: number ${s.seed}.</p>`; // score and sharing
  } // end of finale

  function draw(focus) { // refresh everything
    drawRoom(); drawStats(); drawTape(); // picture, numbers and paper
    $("card").innerHTML = s.phase === "choose" ? morning() : s.phase === "result" ? night() : finale(); // the current step
    const tape = $("tape"); tape.scrollTop = tape.scrollHeight; // follow the newest line
    save(); // keep progress
    if (focus) { $("card").focus({ preventScroll: true }); const top = $("card").getBoundingClientRect().top; if (top < 0 || top > innerHeight * 0.75) $("play").scrollIntoView({ block: "start" }); } // keep the story in view
  } // end of draw

  function begin(seed) { s = E.newGame(seed); draw(true); scrollTo(0, 0); } // sign a new lease

  $("card").addEventListener("click", (e) => { // every button in the story
    const b = e.target.closest("button"); if (!b) return; // ignore other clicks
    if (b.dataset.pick) { s = E.choose(s, Number(b.dataset.pick)); draw(true); } // make a choice
    else if (b.dataset.act === "sleep") { s = E.sleep(s); draw(true); } // next day
    else if (b.dataset.act === "again") begin(s.seed); // same month
    else if (b.dataset.act === "share") { // brag or beg
      const link = location.hostname.endsWith("github.io") ? ` ${location.origin}${location.pathname}#${s.seed}` : ` Month number ${s.seed}.`; // a direct link when the page is public
      const text = `${s.over === "paid" ? `I paid rent in New York and scored ${E.score(s)}` : `New York beat me on day ${s.day}`} in Rent Is Due. Can you survive the same month?${link}`; // the message
      navigator.clipboard.writeText(text).then(() => { $("shared").textContent = "Copied. Send it to someone with bad spending habits."; }, () => { $("shared").textContent = text; }); // copy, or show it
    } // end of actions
  }); // end of listener
  $("same").addEventListener("submit", (e) => { e.preventDefault(); const n = Number($("code").value.trim()); if (Number.isInteger(n) && n > 0 && n < 100000) { $("code").value = ""; begin(n); } else $("code").focus(); }); // join a friend's month
  $("fresh").addEventListener("click", () => { if (location.hash) history.replaceState(null, "", location.pathname); begin(random()); }); // a different month
  addEventListener("hashchange", () => { const n = fromLink(); if (n && n !== s.seed) begin(n); }); // follow links while open

  s = load(); // continue or start
  draw(false); // first picture
} // end of file

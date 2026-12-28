// Cuphead Dual Screen Companion - page logic.
// v1 preview: renders a real save snapshot, plus simulated in-level states
// (boss fight, Run 'n Gun) to show the live screen before the game link exists.
(function () {
  "use strict";

  var C = window.CUPHEAD;
  var demo = window.CUPHEAD_DEMO || null;
  // Inside DroidDeck there is no demo data: the page starts in "waiting" and the game drives it.
  var appMode = !demo;
  var save = demo ? demo.save : null;
  var slot = demo ? demo.slot : null;

  // Link state. "preview" = simulated data (browser preview), "live" = a level is
  // on screen in the game, "idle" = the game is on but no level is active,
  // "waiting" = DroidDeck page is open but the game link is not open yet.
  var link = { mode: appMode ? "waiting" : "preview", state: null, seenAt: 0 };
  var bridgeHooked = false;

  function $(sel) { return document.querySelector(sel); }
  function esc(v) {
    return String(v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec - m * 60;
    return m + ":" + (s < 10 ? "0" : "") + s.toFixed(2);
  }
  function itemName(map, id) {
    if (id === 2147483647 || id === undefined || id === null) return "—";
    return map[String(id)] || "Unknown";
  }
  function tier(grade) {
    if (!grade) return "todo";
    if (grade === "P" || grade === "S") return "gold";
    if (grade[0] === "A") return "a";
    if (grade[0] === "B") return "b";
    if (grade[0] === "C") return "c";
    return "d";
  }

  // ---------- save readers ----------

  function levelObj(id) {
    if (!save || !save.levelDataManager) return null;
    var list = save.levelDataManager.levelObjects || [];
    for (var i = 0; i < list.length; i++) {
      if (Number(list[i].levelID) === Number(id)) return list[i];
    }
    return null;
  }

  function levelResult(id) {
    var o = levelObj(id);
    if (!o || !o.completed) {
      return { done: false, played: !!(o && o.played) };
    }
    return {
      done: true,
      played: true,
      grade: C.grades[o.grade] || "?",
      diff: C.difficulties[o.difficultyBeaten] || "Regular",
      time: o.bestTime < 1e30 ? fmtTime(o.bestTime) : null
    };
  }

  function coinsForLevel(id) {
    var rows = (save && save.coinManager && save.coinManager.LevelsAndCoins) || [];
    for (var i = 0; i < rows.length; i++) {
      if (Number(rows[i].level) === Number(id)) {
        var n = 0;
        for (var c = 1; c <= 5; c++) if (rows[i]["Coin" + c + "Collected"]) n++;
        return { have: n, total: 5 };
      }
    }
    return null;
  }

  function coinTotal() {
    if (!save || !save.coinManager) return 0;
    var cm = save.coinManager;
    var n = 0;
    (cm.coins || []).forEach(function (c) { if (c.collected) n++; });
    (cm.LevelsAndCoins || []).forEach(function (row) {
      for (var c = 1; c <= 5; c++) if (row["Coin" + c + "Collected"]) n++;
    });
    return n;
  }

  function player(key) {
    var inv = (save && save.inventories && save.inventories[key]) || {};
    var lo = (save && save.loadouts && save.loadouts[key]) || {};
    var st = (save && save.statictics && save.statictics[key]) || {};
    return {
      money: inv.money || 0,
      weapons: (inv._weapons || []).map(function (w) { return itemName(C.weapons, w); }),
      supers: (inv._supers || []).map(function (w) { return itemName(C.supers, w); }),
      charms: (inv._charms || []).map(function (w) { return itemName(C.charms, w); }),
      primary: itemName(C.weapons, lo.primaryWeapon),
      secondary: itemName(C.weapons, lo.secondaryWeapon),
      super: itemName(C.supers, lo.super),
      charm: itemName(C.charms, lo.charm),
      deaths: st.numDeaths || 0,
      parries: st.numParriesInRow || 0
    };
  }

  function bossTotals() {
    var done = 0, total = 0;
    C.worlds.forEach(function (w) {
      w.bosses.forEach(function (b) {
        total++;
        if (levelResult(b.id).done) done++;
      });
    });
    return { done: done, total: total };
  }

  function runTotals() {
    var done = 0;
    C.platforming.forEach(function (p) { if (levelResult(p.id).done) done++; });
    return { done: done, total: C.platforming.length };
  }

  function findBoss(id) {
    for (var i = 0; i < C.worlds.length; i++) {
      var w = C.worlds[i];
      for (var j = 0; j < w.bosses.length; j++) {
        if (Number(w.bosses[j].id) === Number(id)) {
          return { boss: w.bosses[j].boss, title: w.bosses[j].title, world: w.name, isDlc: w.id === "dlc" };
        }
      }
    }
    return null;
  }

  function findRun(id) {
    for (var i = 0; i < C.platforming.length; i++) {
      if (Number(C.platforming[i].id) === Number(id)) return C.platforming[i];
    }
    return null;
  }

  // ---------- simulated live states (preview only) ----------
  // The shape of these objects is what the game link will send later.

  var DEMO_FIGHTS = {
    boss: {
      kind: "boss",
      levelId: 1456125457,          // Beppi the Clown - Carnival Kerfuffle
      difficulty: "Regular",
      time: 47.32,
      goalTime: 105,
      hp: 2,
      maxHp: 3,
      parries: 2,
      parryGoal: 3,
      superUsed: 4,
      superGoal: 6,
      progress: 0.58,               // part of the boss health gone
      phase: 2,
      phases: 4
    },
    run: {
      kind: "run",
      levelId: 1499704951,          // Funfair Fever (Run 'n Gun)
      difficulty: "Regular",
      time: 38.5,
      goalTime: 90,
      hp: 3,
      maxHp: 3,
      parries: 1,
      parryGoal: 3,
      coins: 3,
      coinGoal: 5,
      pacifist: false,              // true = no shots fired
      progress: 0.46                // part of the stage passed
    }
  };

  var playState = "boss"; // preview mode: idle | boss | run

  // ---------- view helpers ----------

  function renderChips() {
    var p1 = player("playerOne");
    var p2 = player("playerTwo");
    var chips = [
      { big: slot ? "Slot " + slot : "Slot –", small: link.mode === "preview" ? "Preview data" : link.mode === "waiting" ? "Waiting" : "Live save" },
      { big: String(p1.deaths + p2.deaths), small: "Deaths" },
      { big: String(coinTotal()), small: "Coins" }
    ];
    $("#chips").innerHTML = chips.map(function (c) {
      return '<div class="chip"><b>' + esc(c.big) + "</b><span>" + esc(c.small) + "</span></div>";
    }).join("");
  }

  function tick(kind) {
    // kind: done | open | lost
    var mark = kind === "done" ? "✓" : kind === "lost" ? "✕" : "·";
    var word = kind === "done" ? "Done" : kind === "lost" ? "Lost" : "Open";
    return '<span class="tick is-' + kind + '" title="' + word + '">' + mark + "</span>";
  }

  function pips(have, total, variant) {
    var out = '<span class="pips ' + (variant || "") + '">';
    for (var i = 1; i <= total; i++) out += '<i class="' + (i <= have ? "on" : "") + '"></i>';
    return out + "</span>";
  }

  function hearts(have, total) {
    var out = '<span class="hearts" aria-label="' + have + ' of ' + total + ' HP">';
    for (var i = 1; i <= total; i++) out += '<i class="' + (i <= have ? "on" : "") + '"></i>';
    return out + "</span>";
  }

  // Cuphead cup head: the marker that rides the Run 'n Gun stage bar.
  var CUP_HEAD_SVG =
    '<svg viewBox="0 0 44 50" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      '<path d="M19 22 L22 10 L33 5" fill="none" stroke="#1a1410" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M19 22 L22 10 L33 5" fill="none" stroke="#c8322b" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M19 22 L22 10 L33 5" fill="none" stroke="#fbf3e2" stroke-width="4.6" stroke-dasharray="3.2 4.4"/>' +
      '<path d="M34 27 H37.5 A5.25 5.25 0 0 1 37.5 37.5 H32.5" fill="none" stroke="#1a1410" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M9.5 21 H33.5 L32 41 Q31 45.5 26.5 45.5 H16.5 Q12 45.5 11 41 Z" fill="#fbf3e2" stroke="#1a1410" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="6.5" y="16.5" width="30" height="6.5" rx="3.25" fill="#fbf3e2" stroke="#1a1410" stroke-width="3"/>' +
      '<ellipse cx="17" cy="29.5" rx="3.3" ry="4.4" fill="#1a1410"/>' +
      '<ellipse cx="27" cy="29.5" rx="3.3" ry="4.4" fill="#1a1410"/>' +
      '<ellipse cx="22" cy="35.5" rx="2.8" ry="2.2" fill="#c8322b" stroke="#1a1410" stroke-width="1.6"/>' +
      '<path d="M15.5 39.5 Q22 44.5 28.5 39.5" fill="none" stroke="#1a1410" stroke-width="2.4" stroke-linecap="round"/>' +
    "</svg>";

  // Checkered flag: the goal at the end of the Run 'n Gun stage bar.
  var GOAL_FLAG_SVG =
    '<span class="goal-flag" title="Goal">' +
      '<svg viewBox="0 0 30 34" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
        '<rect x="2.5" y="1.5" width="4.5" height="31" rx="2.25" fill="#1a1410"/>' +
        '<rect x="7" y="4" width="21" height="13" fill="#fbf3e2" stroke="#1a1410" stroke-width="2.4"/>' +
        '<path d="M7 4 H14 V10.5 H7 Z M21 4 H28 V10.5 H21 Z M14 10.5 H21 V17 H14 Z" fill="#1a1410"/>' +
      "</svg>" +
    "</span>";

  function goalTile(opts) {
    // opts: { title, status, big, visual, detail, note }
    return (
      '<article class="goal is-' + opts.status + '">' +
        '<header><h4>' + esc(opts.title) + "</h4>" + tick(opts.status) + "</header>" +
        (opts.visual || (opts.big ? '<b class="goal-big">' + esc(opts.big) + "</b>" : "")) +
        (opts.detail ? '<p class="goal-detail">' + esc(opts.detail) + "</p>" : "") +
        (opts.note ? '<p class="goal-note">' + esc(opts.note) + "</p>" : "") +
      "</article>"
    );
  }

  function timeTile(st) {
    var ok = st.time <= st.goalTime;
    return goalTile({
      title: "Time",
      status: ok ? "done" : "lost",
      big: fmtTime(st.time),
      detail: ok ? "Under " + fmtTime(st.goalTime) + " — on the clock." : "Over " + fmtTime(st.goalTime) + " — time goal lost.",
      note: ok ? "" : "The clock is still running."
    });
  }

  function hpTile(st) {
    var ok = st.hp >= 3;
    return goalTile({
      title: "HP",
      status: ok ? "open" : "lost",
      visual: hearts(st.hp, st.maxHp),
      detail: ok ? "Finish with 3 HP or more." : "Hit taken — finishing with 3 HP is out.",
      note: ok ? "No hit yet." : "You can still finish the fight."
    });
  }

  function parryTile(st) {
    var ok = st.parries >= st.parryGoal;
    return goalTile({
      title: "Parries",
      status: ok ? "done" : "open",
      visual: pips(st.parries, st.parryGoal, "pips-parry"),
      big: st.parries + " / " + st.parryGoal,
      detail: ok ? "Parry goal met." : "Land " + st.parryGoal + " parries in the fight."
    });
  }

  function superTile(st) {
    var ok = st.superUsed >= st.superGoal;
    return goalTile({
      title: "Super meter",
      status: ok ? "done" : "open",
      visual: pips(st.superUsed, st.superGoal, "pips-cards"),
      big: st.superUsed + " / " + st.superGoal + " cards",
      detail: ok ? "Meter goal met." : "Spend " + st.superGoal + " cards before the win."
    });
  }

  function coinTile(st) {
    var ok = st.coins >= st.coinGoal;
    return goalTile({
      title: "Coins",
      status: ok ? "done" : "open",
      visual: pips(st.coins, st.coinGoal, "pips-coins"),
      big: st.coins + " / " + st.coinGoal,
      detail: ok ? "All coins found." : "Find the 5 coins in this stage."
    });
  }

  function pacifistTile(st) {
    return goalTile({
      title: "Pacifist",
      status: st.pacifist ? "done" : "lost",
      big: st.pacifist ? "Clean" : "Shots fired",
      detail: st.pacifist ? "P rank is still possible." : "P rank needs no shots fired.",
      note: st.pacifist ? "No shots fired." : "P rank is out for this run."
    });
  }

  function renderLive(s) {
    // Screen type comes from the level (s.kind). It is read again on every live
    // message, so a level that has both switches to the boss screen when the
    // boss fight appears, and back to the Run 'n Gun screen after it.
    var isBoss = s.kind === "boss" || (!s.kind && (s.phases | 0) > 0);
    var kindLabel = isBoss ? "Boss fight" : (s.kind === "run" ? "Run 'n Gun" : "Level");
    // A boss fight inside a Run 'n Gun stage is not in the boss list: look in both lists.
    var bossInfo = findBoss(s.levelId);
    var runInfo = findRun(s.levelId);
    var info = isBoss ? (bossInfo || runInfo) : (runInfo || bossInfo);
    var title, name, world = "";
    if (!info) {
      name = "Level " + s.levelId;
      title = kindLabel;
    } else if (info.boss) {
      name = info.boss; title = info.title; world = info.world;
    } else {
      name = info.name; title = info.isle;
    }
    var eyebrow = kindLabel + " · " + s.difficulty + (isBoss && world ? " · " + world : "");
    var pct = Math.round(s.progress * 100);
    var healthPct = Math.max(0, Math.min(100, 100 - pct));
    var livePill = link.mode === "live"
      ? '<span class="pill pill-live">Live · from the game</span>'
      : '<span class="pill pill-live">Preview · not live yet</span>';

    var goals = [timeTile(s), hpTile(s), parryTile(s)];
    if (isBoss) goals.push(superTile(s));
    else { goals.push(coinTile(s)); goals.push(pacifistTile(s)); }

    var lost = [];
    if (s.time > s.goalTime) lost.push("Time");
    if (s.hp < 3) lost.push("HP");
    if (!isBoss && !s.pacifist) lost.push("Pacifist");
    var pace = lost.length
      ? '<span class="pace is-lost">Top grade lost: ' + esc(lost.join(" · ")) + "</span>"
      : '<span class="pace">All top-grade goals still open</span>';

    // Boss: health bar left (100% at the start, 0% at the knockout) with phase pips.
    // Run 'n Gun: stage progress bar.
    var barBlock;
    if (isBoss) {
      var phases = s.phases | 0;
      var phase = s.phase | 0;
      var phaseText = phases > 0 ? " · Phase " + Math.max(1, phase) + " of " + phases : "";
      var phasePips = "";
      if (phases > 0) {
        phasePips = '<div class="phase-pips" aria-label="Phase ' + esc(Math.max(1, phase)) + " of " + esc(phases) + '">';
        for (var pi = 1; pi <= phases; pi++) {
          phasePips += '<i class="' + (pi <= phase ? "on" : "") + (pi === phase ? " is-now" : "") + '"></i>';
        }
        phasePips += "<span>Phase " + esc(Math.max(1, phase)) + " of " + esc(phases) + "</span></div>";
      }
      barBlock =
        '<div class="progress-row">' +
          '<span class="progress-label">Boss health' + esc(phaseText) + "</span>" +
          "<b>" + healthPct + "% left</b>" +
        "</div>" +
        '<div class="progress progress-hp" role="progressbar" aria-valuenow="' + healthPct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Boss health left">' +
          '<div class="progress-fill" style="width:' + healthPct + '%"></div>' +
        "</div>" +
        phasePips;
    } else {
      barBlock =
        '<div class="progress-row">' +
          '<span class="progress-label">Stage progress</span>' +
          "<b>" + pct + "%</b>" +
        "</div>" +
        '<div class="progress progress-run" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Stage progress">' +
          '<div class="progress-fill" style="width:' + pct + '%"></div>' +
          GOAL_FLAG_SVG +
          '<span class="runner" style="--p:' + pct + '">' + CUP_HEAD_SVG + "</span>" +
        "</div>";
    }

    return (
      '<article class="live">' +
        '<div class="live-top">' +
          "<div>" +
            '<span class="eyebrow">' + esc(eyebrow) + "</span>" +
            '<p class="boss-title">' + esc(title) + "</p>" +
            '<h2 class="boss-name">' + esc(name) + "</h2>" +
            '<div class="live-chips">' + pace + livePill + "</div>" +
          "</div>" +
          '<div class="timer-box"><b>' + esc(fmtTime(s.time)) + '</b><span>' + (isBoss ? "Attempt time" : "Stage time") + "</span></div>" +
        "</div>" +

        barBlock +

        '<div class="objective-head">' +
          "<h3>Top-grade goals</h3>" +
          '<p>S needs Expert. These goals also raise your grade on Regular and Simple.</p>' +
        "</div>" +
        '<div class="objectives' + (goals.length === 5 ? " objectives-5" : "") + '">' + goals.join("") + "</div>" +
      "</article>"
    );
  }

  // ---------- idle (no fight) ----------

  function renderWaitingBody() {
    if (save) return renderIdleBody();
    return (
      '<div class="hero">' +
        '<div class="hero-copy">' +
          '<span class="eyebrow">Waiting</span>' +
          "<h2>Waiting for Cuphead.</h2>" +
          "<p>Start Cuphead on this device. This screen switches to the live fight view when a level starts, and to your save progress when the game is on the map.</p>" +
          '<div class="hero-pills"><span class="pill">Link · not open yet</span></div>' +
        "</div>" +
        '<div class="hero-art" aria-hidden="true"><div class="sunburst"></div><div class="hero-mark">C</div></div>' +
      "</div>"
    );
  }

  function renderIdleBody() {
    var p1 = player("playerOne");
    var p2 = player("playerTwo");
    var b = bossTotals();
    var r = runTotals();
    var pct = b.total ? Math.round((b.done / b.total) * 100) : 0;

    function statCard(num, label, sub) {
      return '<div class="stat"><b>' + esc(num) + "</b><span>" + esc(label) + "</span><em>" + esc(sub) + "</em></div>";
    }

    function loadoutSlot(label, value) {
      var empty = value === "—";
      return '<div class="slot' + (empty ? " is-empty" : "") + '"><span>' + esc(label) + "</span><b>" + esc(value) + "</b></div>";
    }

    function playerCard(name, p) {
      return (
        '<article class="player-card">' +
          '<header><h4>' + esc(name) + '</h4><span class="money">' + esc(p.money) + " coins in hand</span></header>" +
          '<div class="loadout-grid">' +
            loadoutSlot("Primary", p.primary) +
            loadoutSlot("Secondary", p.secondary) +
            loadoutSlot("Super", p.super) +
            loadoutSlot("Charm", p.charm) +
          "</div>" +
          '<div class="inv-row"><span class="inv-label">Owned</span>' +
            '<div class="inv-chips">' +
              p.weapons.map(function (w) { return '<i class="pill pill-weapon">' + esc(w) + "</i>"; }).join("") +
              p.supers.map(function (w) { return '<i class="pill pill-super">' + esc(w) + "</i>"; }).join("") +
              p.charms.map(function (w) { return '<i class="pill pill-charm">' + esc(w) + "</i>"; }).join("") +
            "</div>" +
          "</div>" +
          '<p class="deaths">' + esc(p.deaths) + " deaths</p>" +
        "</article>"
      );
    }

    return (
      '<div class="hero">' +
        '<div class="hero-copy">' +
          '<span class="eyebrow">Save slot ' + esc(slot || "–") + "</span>" +
          "<h2>No fight on the top screen yet.</h2>" +
          "<p>This page is on and ready. When the game link is on, the live boss name, attempt timer, your HP and Super meter show here.</p>" +
          '<div class="hero-pills"><span class="pill pill-live">' + (link.mode === "preview" ? "Preview · real save" : link.mode === "idle" ? "Live · link on" : "Saved progress") + '</span><span class="pill">Saved progress below</span></div>' +
        "</div>" +
        '<div class="hero-art" aria-hidden="true">' +
          '<div class="sunburst"></div>' +
          '<div class="hero-mark">C</div>' +
        "</div>" +
      "</div>" +

      '<div class="stat-row">' +
        statCard(b.done + " / " + b.total, "Bosses beaten", pct + "% of the roster") +
        statCard(r.done + " / " + r.total, "Run 'n Gun stages", "Coin hunts done") +
        statCard(p1.deaths + p2.deaths, "Total deaths", "Player 1: " + p1.deaths + " · Player 2: " + p2.deaths) +
        statCard(coinTotal(), "Coins collected", "All saves for this slot") +
      "</div>" +

      '<h3 class="section-title"><span>Current loadout</span></h3>' +
      '<div class="duo">' +
        playerCard("Player 1", p1) +
        playerCard("Player 2", p2) +
      "</div>" +

      '<p class="footnote">' + (link.mode === "preview"
        ? "Preview built from your real Steam Deck save (slot " + esc(slot) + ", 26 Dec 2026). Game link is off."
        : "Save slot " + esc(slot) + " from the game, sent over the live link.") + "</p>"
    );
  }

  function showPlayState(state) {
    playState = state;
    if (link.mode !== "preview") return;
    document.querySelectorAll(".seg-btn").forEach(function (b) {
      var on = b.getAttribute("data-state") === state;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    renderPlayBody();
  }

  function renderPlayBody() {
    var body = $("#play-body");
    if (!body) return;
    if (link.mode === "live" && link.state) body.innerHTML = renderLive(link.state);
    else if (link.mode === "idle") body.innerHTML = renderIdleBody();
    else if (link.mode === "waiting") body.innerHTML = renderWaitingBody();
    else body.innerHTML = playState === "idle" ? renderIdleBody() : renderLive(DEMO_FIGHTS[playState]);
  }

  function renderPlayBar() {
    var bar = $(".preview-bar");
    if (!bar) return;
    if (appMode) {
      bar.classList.toggle("is-live", link.mode !== "waiting");
      var text = link.mode === "live" ? "Live data from the game" : link.mode === "idle" ? "Game is on · no level yet" : "Waiting for Cuphead";
      bar.innerHTML =
        '<span class="preview-tag">' + (link.mode === "waiting" ? "Waiting" : "Live link") + "</span>" +
        '<span class="live-source"><i class="live-dot" aria-hidden="true"></i>' + text + "</span>" +
        '<span class="preview-note">' + (link.mode === "waiting" ? "Start Cuphead. This screen opens when the game links." : "The game drives this screen.") + "</span>";
      renderChips();
      return;
    }
    var live = link.mode !== "preview";
    bar.classList.toggle("is-live", live);
    if (live) {
      bar.innerHTML =
        '<span class="preview-tag">Live link</span>' +
        '<span class="live-source"><i class="live-dot" aria-hidden="true"></i>' +
          (link.mode === "live" ? "Live data from the game" : "Game is on · no level yet") + "</span>" +
        '<span class="preview-note">The game drives this screen. The preview switch comes back when the link stops.</span>';
      renderChips();
      return;
    }
    bar.innerHTML =
      '<span class="preview-tag">Preview state</span>' +
      '<div class="seg" role="group" aria-label="Simulated screen state">' +
        '<button class="seg-btn" type="button" data-state="idle">Not in a level</button>' +
        '<button class="seg-btn" type="button" data-state="boss">Boss fight</button>' +
        '<button class="seg-btn" type="button" data-state="run">Run \'n Gun</button>' +
      "</div>" +
      '<span class="preview-note">Simulated for preview. The game link will drive this screen.</span>';
    document.querySelectorAll(".seg-btn").forEach(function (b) {
      var on = b.getAttribute("data-state") === playState;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.addEventListener("click", function () { showPlayState(b.getAttribute("data-state")); });
    });
    renderChips();
  }

  function renderPlayShell() {
    $("#panel-play").innerHTML = '<div class="preview-bar"></div><div id="play-body"></div>';
    renderPlayBar();
    renderPlayBody();
  }

  // ---------- game link ----------
  // DroidDeck sends each link line as a string to onMessage: hello, save, live, idle.

  function handleLinkMessage(raw) {
    var msg = raw;
    if (typeof msg === "string") {
      try { msg = JSON.parse(msg); } catch (e) { return; }
    }
    if (msg && !msg.type && typeof msg.data === "string") {
      try { msg = JSON.parse(msg.data); } catch (e) { return; }
    }
    if (!msg || !msg.type) return;

    if (msg.type === "save" && msg.save) {
      save = msg.save;
      if (msg.slot) slot = msg.slot;
      link.seenAt = Date.now();
      if (link.mode === "waiting") link.mode = "idle";
      renderAll();
      return;
    }
    if (msg.type === "live" && msg.state) {
      link.mode = "live";
      link.state = msg.state;
      link.seenAt = Date.now();
      if (!$("#play-body")) renderAll(); else { renderPlayBar(); renderPlayBody(); }
      syncGuideToLive();
      return;
    }
    if (msg.type === "idle") {
      link.seenAt = Date.now();
      if (link.mode !== "idle") {
        link.mode = "idle";
        link.state = null;
        if (!$("#play-body")) renderAll(); else { renderPlayBar(); renderPlayBody(); }
        clearGuideLive();
      }
      return;
    }
    if (msg.type === "hello") {
      link.seenAt = Date.now();
      if (link.mode === "waiting") { link.mode = "idle"; renderPlayBar(); renderPlayBody(); }
    }
  }

  function renderAll() {
    renderChips();
    if (save) {
      if (!$("#play-body")) renderPlayShell(); else { renderPlayBar(); renderPlayBody(); }
      renderIsles();
    }
    renderGuide();
  }

  function hookBridge() {
    if (bridgeHooked) return;
    var droid = window.droiddeck;
    if (droid && typeof droid.onMessage === "function") {
      bridgeHooked = true;
      try {
        droid.onMessage(handleLinkMessage);
        if (typeof droid.onStatus === "function") {
          droid.onStatus(function (status) {
            // DroidDeck sends a string: "waiting", "connected" or "port_busy".
            var up = status === "connected" || status === true || (status && (status.connected === true || status.state === "connected"));
            if (appMode) {
              if (up) {
                if (link.mode === "waiting") { link.mode = "idle"; link.seenAt = Date.now(); renderPlayBar(); renderPlayBody(); }
              } else if (link.mode !== "waiting") {
                link.mode = "waiting"; link.state = null; renderPlayBar(); renderPlayBody(); clearGuideLive();
              }
              return;
            }
            if (!status || status.connected === false || status.state === "closed") {
              if (link.mode !== "preview") { link.mode = "preview"; link.state = null; renderPlayBar(); renderPlayBody(); }
            }
          });
        }
      } catch (e) { /* bridge not ready */ }
    }
  }

  window.CupheadCompanion = { handleMessage: handleLinkMessage, state: function () { return link; } };

  // ---------- isles ----------

  function bossCard(b) {
    var r = levelResult(b.id);
    var done = r.done;
    var stamp = done ? r.grade : "—";
    var meta = done
      ? '<span class="diff">' + esc(r.diff) + '</span><span class="time">' + esc(r.time || "—") + "</span>"
      : '<span class="todo-text">' + (r.played ? "Tried, not beaten" : "Not beaten yet") + "</span>";
    return (
      '<article class="boss-card ' + (done ? "is-done tier-" + tier(r.grade) : "is-todo") + '">' +
        '<div class="stamp">' + esc(stamp) + "</div>" +
        '<p class="boss-title">' + esc(b.title) + "</p>" +
        '<h4 class="boss-name">' + esc(b.boss) + "</h4>" +
        '<div class="boss-meta">' + meta + "</div>" +
      "</article>"
    );
  }

  function runCard(p) {
    var r = levelResult(p.id);
    var done = r.done;
    var coins = coinsForLevel(p.id);
    var stamp = done ? r.grade : "—";
    var meta = done
      ? '<span class="diff">' + esc(r.diff) + '</span><span class="time">' + esc(r.time || "—") + "</span>"
      : '<span class="todo-text">' + (r.played ? "Tried, not beaten" : "Not beaten yet") + "</span>";
    var dots = "";
    if (coins) {
      dots = '<div class="coin-dots" title="Coins found">' +
        [1, 2, 3, 4, 5].map(function (i) {
          return '<i class="' + (i <= coins.have ? "on" : "") + '"></i>';
        }).join("") +
        '<span>' + coins.have + "/" + coins.total + " coins</span></div>";
    }
    return (
      '<article class="boss-card run-card ' + (done ? "is-done tier-" + tier(r.grade) : "is-todo") + '">' +
        '<div class="stamp">' + esc(stamp) + "</div>" +
        '<p class="boss-title">' + esc(p.isle) + "</p>" +
        '<h4 class="boss-name">' + esc(p.name) + "</h4>" +
        '<div class="boss-meta">' + meta + "</div>" +
        dots +
      "</article>"
    );
  }

  function renderIsles() {
    var html = "";
    C.worlds.forEach(function (w) {
      var done = 0;
      w.bosses.forEach(function (b) { if (levelResult(b.id).done) done++; });
      var complete = done === w.bosses.length;
      html +=
        '<section class="isle">' +
          '<div class="isle-head">' +
            "<h2>" + esc(w.name) + "</h2>" +
            '<span class="isle-note">' + esc(w.note) + "</span>" +
            '<span class="isle-count' + (complete ? " is-complete" : "") + '">' + done + " / " + w.bosses.length + (complete ? " souls" : " beaten") + "</span>" +
          "</div>" +
          '<div class="boss-grid">' + w.bosses.map(bossCard).join("") + "</div>" +
        "</section>";
    });

    html +=
      '<section class="isle">' +
        '<div class="isle-head"><h2>Run \'n Gun</h2><span class="isle-note">Six stages across the first three isles.</span></div>' +
        '<div class="boss-grid">' + C.platforming.map(runCard).join("") + "</div>" +
      "</section>";

    $("#panel-isles").innerHTML = html;
  }

  // ---------- guide ----------
  // Guide data lives in guide-data.js (window.CUPHEAD_GUIDE), keyed by level ID.

  var GUIDE_GROUPS = null;
  // guide.id = the selected boss or stage. guide.liveKey = the live fight we last highlighted.
  var guide = { id: "6", liveKey: "" };

  function guideGroups() {
    if (GUIDE_GROUPS) return GUIDE_GROUPS;
    GUIDE_GROUPS = C.worlds.map(function (w) {
      return {
        id: w.id,
        name: w.name,
        items: w.bosses.map(function (b) {
          return { id: String(b.id), name: b.boss, title: b.title, run: false };
        })
      };
    });
    GUIDE_GROUPS.push({
      id: "runs",
      name: "Run 'n Gun",
      items: C.platforming.map(function (p) {
        return { id: String(p.id), name: p.name, title: p.isle, run: true };
      })
    });
    return GUIDE_GROUPS;
  }

  function findGuide(id) {
    var groups = guideGroups();
    for (var i = 0; i < groups.length; i++) {
      for (var j = 0; j < groups[i].items.length; j++) {
        if (groups[i].items[j].id === String(id)) return { group: groups[i], item: groups[i].items[j] };
      }
    }
    return null;
  }

  function fmtGoalTime(sec) {
    var m = Math.floor(sec / 60);
    var s = Math.round(sec - m * 60);
    if (s === 60) { m++; s = 0; }
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  // [Simple, Regular, Expert] -> "Simple 900 · Regular 1,235 · Expert 1,300"
  function triText(vals, fmt) {
    var names = ["Simple", "Regular", "Expert"];
    var parts = [];
    for (var i = 0; i < 3; i++) {
      if (vals[i] !== null && vals[i] !== undefined) parts.push(names[i] + " " + fmt(vals[i]));
    }
    return parts.join(" · ");
  }

  function isLiveFor(id) {
    return link.mode === "live" && !!link.state && String(link.state.levelId) === String(id);
  }

  // When a level goes live, the guide jumps to that boss (or stage) and marks the phase.
  function syncGuideToLive() {
    if (!isLiveFor(link.state ? link.state.levelId : "")) return;
    var found = findGuide(link.state.levelId);
    if (!found) return;
    var id = found.item.id;
    var phase = link.state.phase | 0;
    var phases = link.state.phases | 0;
    var key = id + ":" + phase + "/" + phases;
    var changed = guide.liveKey !== key || guide.id !== id;
    guide.id = id;
    guide.liveKey = key;
    if (changed) renderGuide();
  }

  function clearGuideLive() {
    if (guide.liveKey) {
      guide.liveKey = "";
      renderGuide();
    }
  }

  function guideFacts(facts) {
    return '<div class="facts facts-' + facts.length + '">' + facts.map(function (f) {
      return '<div class="fact"><span>' + esc(f.label) + '</span><b>' + esc(f.value) + "</b></div>";
    }).join("") + "</div>";
  }

  function phaseCountText(n) {
    return n + (n === 1 ? " phase" : " phases");
  }

  function renderBossGuide(g, item, e) {
    var live = isLiveFor(item.id);
    var livePhase = live ? (link.state.phase | 0) : 0;
    var livePhases = live ? (link.state.phases | 0) : 0;
    var liveDiff = live ? (link.state.difficulty || "") : "";
    // Some bosses have a different phase count on Expert (for example Cagney and Wally).
    // Use the list for the mode you play; the Regular list is the default.
    var modeList = live && e.phasesByMode && e.phasesByMode[liveDiff] ? e.phasesByMode[liveDiff] : null;
    var phaseList = modeList || e.phases || [];
    var guidePhases = phaseList.length;
    // The game counts phases from its own timeline: Simple drops parts and some bosses
    // add a secret part. Mark a guide phase only when both counts are equal. If they
    // differ, no phase is marked, so the mark can never sit on the wrong fight part.
    var markPhase = live && livePhases > 0 && livePhases === guidePhases && livePhase >= 1 && livePhase <= guidePhases;
    var liveMismatch = live && livePhases > 0 && livePhases !== guidePhases;
    var facts = [];
    if (e.hp) facts.push({ label: "Boss HP", value: triText(e.hp, function (n) { return Number(n).toLocaleString("en-US"); }) });
    if (e.time) facts.push({ label: "Time goal", value: typeof e.time === "string" ? e.time : triText(e.time, fmtGoalTime) });
    facts.push({ label: "Parries", value: String(e.parries || 3) });
    facts.push({ label: "Super meter", value: (e.superGoal || 6) + " cards" });

    var phases = phaseList.map(function (p, i) {
      var now = markPhase && livePhase === i + 1;
      return '<li class="phase' + (now ? " is-now" : "") + '"><b>' + esc(p.name) + "</b>" +
        (now ? '<span class="now-tag">You are here</span>' : "") +
        "<p>" + esc(p.text) + "</p></li>";
    }).join("");

    var tips = (e.tips || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");

    var lo = e.loadout || {};
    var loItems = [];
    (lo.weapons || []).forEach(function (w) { loItems.push('<span class="pill pill-weapon">' + esc(w) + "</span>"); });
    if (lo.super) loItems.push('<span class="pill pill-super">' + esc(lo.super) + "</span>");
    if (lo.charm) loItems.push('<span class="pill pill-charm">' + esc(lo.charm) + "</span>");

    var noteParts = [];
    if (modeList) noteParts.push(esc(liveDiff) + " list");
    if (markPhase) noteParts.push("now: phase " + livePhase + " of " + guidePhases);
    else if (live && livePhase > 0 && livePhases > 0) noteParts.push("in game: phase " + livePhase + " of " + livePhases);
    var phaseNote = noteParts.length ? " <small>" + noteParts.join(" · ") + "</small>" : "";

    return (
      '<article class="guide-card guide-boss">' +
        '<header class="guide-head">' +
          "<div>" +
            '<span class="eyebrow">' + esc(g.name) + " · Boss guide</span>" +
            "<h2>" + esc(item.name) + "</h2>" +
            '<p class="guide-subtitle">' + esc(item.title) + "</p>" +
          "</div>" +
          (live ? '<span class="guide-live-tag">Live now</span>' : "") +
        "</header>" +
        guideFacts(facts) +
        (phases ? '<h3 class="guide-sub">Phases' + phaseNote + '</h3><ol class="phases">' + phases + "</ol>" : "") +
        (liveMismatch ? '<p class="guide-note">The game counts ' + esc(phaseCountText(livePhases)) + " in this fight. This guide lists " + guidePhases + ", so no guide phase is marked.</p>" : "") +
        (tips ? '<h3 class="guide-sub">Tips</h3><ul class="tips">' + tips + "</ul>" : "") +
        (loItems.length || lo.note
          ? '<h3 class="guide-sub">Loadout that works</h3><div class="loadout-row">' + loItems.join("") + "</div>" +
            (lo.note ? '<p class="guide-note">' + esc(lo.note) + "</p>" : "")
          : "") +
      "</article>"
    );
  }

  function renderRunGuide(g, item, e) {
    var live = isLiveFor(item.id);
    var facts = [
      { label: "Coins", value: "5 of 5" },
      { label: "Parries", value: String(e.parries || 3) },
      { label: "HP", value: "3 at the end" }
    ];
    var coins = (e.coins || []).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("");
    var tips = (e.tips || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    return (
      '<article class="guide-card guide-boss">' +
        '<header class="guide-head">' +
          "<div>" +
            '<span class="eyebrow">' + esc(g.name) + " · Stage guide</span>" +
            "<h2>" + esc(item.name) + "</h2>" +
            '<p class="guide-subtitle">' + esc(item.title) + " · Run 'n Gun</p>" +
          "</div>" +
          (live ? '<span class="guide-live-tag">Live now</span>' : "") +
        "</header>" +
        guideFacts(facts) +
        '<p class="guide-note">The time goal and stage time come from the game on the Play tab. Coins take the place of the Super meter goal. A run with no shots fired earns P.</p>' +
        (coins ? '<h3 class="guide-sub">Coins <small>5 in the stage</small></h3><ol class="coins">' + coins + "</ol>" : "") +
        (tips ? '<h3 class="guide-sub">Pacifist tips</h3><ul class="tips">' + tips + "</ul>" : "") +
        (e.note ? '<p class="guide-note">' + esc(e.note) + "</p>" : "") +
      "</article>"
    );
  }

  function renderGuide() {
    var groups = guideGroups();
    var found = findGuide(guide.id);
    if (!found) found = { group: groups[0], item: groups[0].items[0] };
    var g = found.group, item = found.item;
    guide.id = item.id;

    var picker =
      '<div class="guide-picker">' +
        '<div class="guide-isles" role="group" aria-label="Isle">' +
          groups.map(function (gr) {
            return '<button class="guide-isle-btn' + (gr.id === g.id ? " is-active" : "") + '" type="button" data-group="' + esc(gr.id) + '">' + esc(gr.name) + "</button>";
          }).join("") +
        "</div>" +
        '<div class="guide-picks" role="group" aria-label="Boss or stage">' +
          g.items.map(function (it) {
            return '<button class="guide-pick' + (it.id === item.id ? " is-active" : "") + '" type="button" data-id="' + esc(it.id) + '">' +
              (isLiveFor(it.id) ? '<i class="live-dot" aria-hidden="true"></i>' : "") + esc(it.name) + "</button>";
          }).join("") +
        "</div>" +
      "</div>";

    var data = window.CUPHEAD_GUIDE || {};
    var e = item.run ? (data.runs || {})[item.id] : (data.bosses || {})[item.id];
    var card;
    if (!e) {
      card = '<article class="guide-card guide-boss"><span class="eyebrow">' + esc(g.name) + '</span><h2>' + esc(item.name) + '</h2><p class="guide-note">No guide written yet for this level.</p></article>';
    } else if (item.run) {
      card = renderRunGuide(g, item, e);
    } else {
      card = renderBossGuide(g, item, e);
    }

    var rules =
      '<article class="guide-card guide-rules">' +
        '<span class="eyebrow">How grading works</span>' +
        "<h2>Every win gets a grade.</h2>" +
        "<p>The game scores each cleared level on these parts:</p>" +
        '<ul class="grade-list">' +
          "<li><b>Difficulty</b><span>Simple tops out at B+. Regular goes up to A+. S rank needs Expert.</span></li>" +
          "<li><b>Time</b><span>Beat the time goal. It is 2:00 on most bosses and 3:00 for The Devil and Chef Saltbaker. King Dice gets 1:00 plus 1:00 for each mini-boss. The game gives some leeway over the goal.</span></li>" +
          "<li><b>HP</b><span>Finish with at least 3 HP.</span></li>" +
          "<li><b>Parries</b><span>Land 3 parries that count. Some story parries do not count.</span></li>" +
          "<li><b>Super meter</b><span>Spend 6 super meter cards. A Super Art that hits counts as 5.</span></li>" +
        "</ul>" +
        '<p class="muted">In Run \'n Gun stages, found coins take the place of the Super meter goal, and a run with no shots fired earns P. Boss HP and time goals in these guides come from the game code.</p>' +
      "</article>";

    var root = $("#panel-guide");
    root.innerHTML = picker + card + rules;

    root.querySelectorAll(".guide-isle-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var gid = b.getAttribute("data-group");
        var grp = null;
        guideGroups().forEach(function (x) { if (x.id === gid) grp = x; });
        if (!grp) return;
        var same = grp.items.some(function (it) { return it.id === guide.id; });
        if (!same) guide.id = grp.items[0].id;
        renderGuide();
      });
    });
    root.querySelectorAll(".guide-pick").forEach(function (b) {
      b.addEventListener("click", function () {
        guide.id = b.getAttribute("data-id");
        renderGuide();
      });
    });
  }

  // ---------- tabs ----------

  function showTab(name) {
    document.querySelectorAll(".tab").forEach(function (t) {
      var on = t.getAttribute("data-tab") === name;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll(".panel").forEach(function (p) {
      p.classList.toggle("is-active", p.id === "panel-" + name);
    });
    try { history.replaceState(null, "", "#" + name); } catch (e) { /* ignore */ }
  }

  document.querySelectorAll(".tab").forEach(function (t) {
    t.addEventListener("click", function () { showTab(t.getAttribute("data-tab")); });
  });

  renderChips();
  renderPlayShell();
  renderIsles();
  renderGuide();
  var start = (location.hash || "#play").slice(1);
  showTab(["play", "isles", "guide"].indexOf(start) >= 0 ? start : "play");

  // DroidDeck serves its bridge at /droiddeck/bridge.js. Load it inside the app only
  // (not in the local preview) when the app has not injected window.droiddeck itself.
  if (!window.droiddeck) {
    var host = location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1" && host.slice(-13) !== "freebuff.site" && location.protocol !== "file:") {
      var bridgeScript = document.createElement("script");
      bridgeScript.src = "/droiddeck/bridge.js";
      bridgeScript.onload = function () { hookBridge(); };
      document.head.appendChild(bridgeScript);
    }
  }
  hookBridge();
  setInterval(hookBridge, 500);
  // If the live fight data stops (no message for 7 s), leave the fight screen.
  // DroidDeck: back to "game is on" (idle). Browser preview: back to the preview switch.
  setInterval(function () {
    if (link.mode === "live" && Date.now() - link.seenAt > 7000) {
      link.mode = appMode ? "idle" : "preview";
      link.state = null;
      renderPlayBar();
      renderPlayBody();
      clearGuideLive();
    }
  }, 1000);
})();

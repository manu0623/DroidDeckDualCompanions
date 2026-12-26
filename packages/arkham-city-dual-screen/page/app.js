"use strict";
// Draws the lines from the Arkham Dual Screen BmSDK script (link: listen tcp://127.0.0.1:24720, lines, token).
// Mod -> page: HELLO<TAB>{json}, STATE<TAB>{json}, RESULT<TAB>command<TAB>ok|err<TAB>message.
// Page -> mod: "detective", "gadget <number>", "refresh", "mark...", "clear".

const $ = (id) => document.getElementById(id);
let status = "waiting";
let state = null;
let queued = false;
let toastTimer = 0;
let gadgetSig = "";
let setupChecked = false;
let mapGroups = null;
let mapLoadState = "idle";
let mapError = "";
let mapView = "area";
let selectedMarker = null;
let markedMarker = null;
let mapHits = [];
let streetImg = null;
let streetReady = false;
let streetFailed = false;
let mapGroupKey = "";
let fullMap = false;
// Smoothed map camera: the map glides to each new STATE value instead of jumping.
let mapViewPos = { x: 0, y: 0, z: 0, yaw: 0, camYaw: 0, ready: false };
let mapTargetPos = { x: 0, y: 0, z: 0, yaw: 0, camYaw: 0, hasPos: false };
let mapRot = 0;
let mapHeading = 0;
let mapAnimId = 0;
let mapLastFrame = 0;
const MAP_FOLLOW_TAU = 0.12;
const MAP_TURN_TAU = 0.12;
// Near view turns the map only after Batman turns this many degrees away from the map heading.
const MAP_TURN_DEADBAND = 18;
let namesSent = false;
// In-game map calibration for page/streets.png (captured from the Arkham City map screen, 1440x1400).
// In the game map, right = +world Y and down = -world X.
const STREET = { w: 1440, h: 1400, a: 0.02170469931300344, u0: 625.6320258618452, v0: 876.3196354777402 };
const STREET_IMAGE = "streets.png";

// Indoor map drawings rendered from the game's own BackScreen map movies (Museum, Steel Mill, Underworld,
// Church, Courthouse, GCPD). World to drawing pixel: u = u0 + a * worldY, v = v0 - a * worldX.
// Same orientation as the street map: world +Y is right, world +X is up.
const INDOOR_MAPS = {
  museum: { img: "maps/museum.png", w: 1100, h: 749, a: 0.029677113010446343, u0: 985.4166666666666, v0: 577.0833333333333 },
  steel: { img: "maps/steel.png", w: 805, h: 1100, a: 0.04944264653002517, u0: 145.24271844660194, v0: 533.2686084142395 },
  under: { img: "maps/under.png", w: 665, h: 1100, a: 0.0401000313509336, u0: 175.97898758357212, v0: 851.5281757402101 },
  church: { img: "maps/church.png", w: 379, h: 230, a: 0.058823529411764705, u0: 325.0, v0: 969.0 },
  court: { img: "maps/court.png", w: 101, h: 307, a: 0.04716981132075472, u0: 256.0, v0: 1027.0 },
  gcpd: { img: "maps/gcpd.png", w: 566, h: 397, a: 0.07299270072992702, u0: 352.0, v0: 323.0 },
  cw: { img: "maps/cw.png", w: 1100, h: 418, a: 0.07394262052647145, u0: 544.2028985507246, v0: 184.05797101449275 },
  pdlcin: { img: "maps/pdlcin.png", w: 1564, h: 1013, a: 0.09090909090909091, u0: 1627, v0: 457 },
  pdlcow: { img: "maps/pdlcow.png", w: 1055, h: 1290, a: 0.030864197530864196, u0: -206, v0: 368 },
  pdlcsm: { img: "maps/pdlcsm.png", w: 367, h: 366, a: 0.08695652173913043, u0: 246, v0: 780 }
};
const indoorImgs = {};
function ensureIndoorImages() {
  for (const key of Object.keys(INDOOR_MAPS)) {
    if (indoorImgs[key]) continue;
    const st = { img: new Image(), ready: false, failed: false };
    st.img.onload = () => { st.ready = true; schedule(); };
    st.img.onerror = () => { st.failed = true; schedule(); };
    st.img.src = INDOOR_MAPS[key].img;
    indoorImgs[key] = st;
  }
}
function indoorImageFor(group) {
  if (!group) return null;
  const key = group.name.toLowerCase();
  const cal = INDOOR_MAPS[key], st = indoorImgs[key];
  return cal && st && st.ready ? { cal: cal, img: st.img } : null;
}

// Finger pan and pinch zoom for the map. x/y are screen pixel offsets, zoom is relative to the fitted view.
const MAP_ZOOM_MIN = 0.6;
const MAP_ZOOM_MAX = 6;
let mapT = { x: 0, y: 0, zoom: 1 };

// Real in-game map glyphs cropped from the Arkham City map screen.
const MAP_ICONS = {};
const MAP_ICON_FILES = ["pickup", "riddle", "cw", "breakable", "ar", "poi", "objective"];
function ensureMapIcons() {
  for (const name of MAP_ICON_FILES) {
    if (MAP_ICONS[name]) continue;
    const img = new Image();
    img.onload = () => schedule();
    img.onerror = () => {};
    img.src = "icons/map/" + name + ".png";
    MAP_ICONS[name] = img;
  }
}

// The game sends raw area names such as OW_A2. These prefixes come from the game's GFxUI.int.
const AREA_NAMES = [
  [/^OW_A/i, "Park Row"],
  [/^OW_B/i, "Amusement Mile"],
  [/^OW_C/i, "Industrial District"],
  [/^OW_D/i, "Metro Subway"],
  [/^OW_E/i, "The Bowery"],
  [/^STEEL/i, "Sionis Steel Mill"],
  [/^MUSEUM/i, "Museum"],
  [/^CHURCH/i, "Church"],
  [/^(COURT|COURTHOUSE)/i, "Two-Face's Courthouse"],
  [/^GCPD/i, "G.C.P.D. Precinct"],
  [/^(NORA|ZSASZ)/i, "Industrial District"],
  [/^(BANESS|IVYLAIR)/i, "Amusement Mile"],
  [/^(HUSH|MADHATTER)/i, "Park Row"],
  [/^CW/i, "The Bowery"],
  [/^PDLC/i, "Harley Quinn's Revenge"],
  [/^UNDER/i, "Underworld"],
  [/^PARKROW/i, "Park Row"]
];
function areaName(raw) {
  const v = String(raw == null ? "" : raw).trim();
  if (!v) return "Gotham City";
  for (const [re, name] of AREA_NAMES) if (re.test(v)) return name;
  if (/^OW_/i.test(v)) return "Arkham City";
  const pretty = v.replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  return pretty || "Gotham City";
}

// Gadget names and icons. The game sends its internal HUD class name in g.hud.
// Names come from the game's GFxUI.int strings. The layout follows the game's gadget grid (5 x 2).
const GADGET_BY_HUD = {
  // Batman and gadget names from GFxUI.int [GadgetSelect].
  RBatarangBm: ["batarang", "Batarang"],
  RbatarangBm: ["batarang", "Batarang"],
  RBatarang_Controllable: ["remote", "Remote Controlled Batarang"],
  Rbatarang_Controllable: ["remote", "Remote Controlled Batarang"],
  Rbatarang_ControllableTut: ["remote", "Remote Controlled Batarang"],
  RCBatarang: ["remote", "Remote Control Batarang"],
  ReverseBatarang: ["remote", "Reverse Batarang"],
  RBatarangNw: ["remote", "Wing-Ding"],
  RBatDistract: ["sonic", "Sonic Batarang"],
  RBatarangRb: ["remote", "Shuriken"],
  RBatarangRb_Controllable: ["remote", "Remote Controlled Shuriken"],
  Batclaw: ["batclaw", "Batclaw"],
  RHarpoonGunBm: ["batclaw", "Batclaw"],
  RHarpoonGunLv2: ["batclaw", "Ultra Batclaw"],
  RRobinBatClaw: ["batclaw", "Zip Kick"],
  UltraBatclaw: ["batclaw", "Ultra Batclaw"],
  Gel: ["gel", "Explosive Gel"],
  QuickGel: ["gel", "Explosive Gel"],
  RGooSprayBm: ["gel", "Explosive Gel"],
  RGooSprayRb: ["gel", "Explosive Gel"],
  RRobinStaffShield: ["shield", "Bullet Shield"],
  RRobinStickyBomb: ["snapflash", "Snap-Flash"],
  RRobinBlowDart: ["dart", "Wrist Dart"],
  RNightwingWristDart: ["dart", "Wrist Dart"],
  RNightwingSticks: ["escrima", "Electrical Blast"],
  RNightwingSticksBounceThrow: ["escrima", "Escrima Stick"],
  CWCaltrops: ["caltrops", "Caltrops"],
  RCwCaltrops: ["caltrops", "Caltrops"],
  RCwBolas: ["bolas", "Bolas"],
  RCwBullWhip: ["whip", "Whip"],
  RSmokeBombBm: ["smoke", "Smoke Pellet"],
  SmokePellets: ["smoke", "Smoke Pellet"],
  SonicBatarang: ["sonic", "Sonic Batarang"],
  SonicBatarangExp: ["sonic", "Sonic Shock Batarang"],
  SonicBatarangShock: ["sonic", "Sonic Shock Batarang"],
  Freeze: ["freeze", "Freeze Blast"],
  RFreezeSprayBm: ["freeze", "Freeze Blast"],
  RFreezeClusterGrenadeBm: ["freezecluster", "Freeze Cluster Grenade"],
  FreezeClusterGrenade: ["freezecluster", "Freeze Cluster Grenade"],
  RLineLauncherBm: ["line", "Line Launcher"],
  LineLauncher: ["line", "Line Launcher"],
  RJammerGadgetBm: ["disruptor", "Disruptor"],
  RFreezeGunJammerBm: ["disruptor", "Disruptor: Freeze Override"],
  JammerMineRemote: ["disruptor", "Disruptor: Mine Detonator"],
  RMagneticBlastBm: ["rec", "Remote Electrical Charge"],
  RMagneticBlastLv2: ["rec", "Remote Electrical Charge"],
  RResonatorTunerBm: ["sequencer", "Cryptographic Sequencer"],
  Resonator: ["sequencer", "Cryptographic Sequencer"],
  MultiBatarang: ["multi", "Multi-Batarang"],
  RCBatarangMulti: ["multi", "Multi-Batarang"]
};
const GADGET_HUD_LOWER = Object.fromEntries(Object.keys(GADGET_BY_HUD).map((k) => [k.toLowerCase(), k]));
const GADGET_BY_ID = {
  0: ["batarang", "Batarang"],
  1: ["remote", "Remote Control Batarang"],
  2: ["multi", "Multi-Batarang"],
  3: ["sonic", "Sonic Batarang"],
  4: ["batclaw", "Batclaw"],
  5: ["gel", "Explosive Gel"],
  6: ["line", "Line Launcher"],
  7: ["sequencer", "Cryptographic Sequencer"],
  8: ["rec", "Remote Electrical Charge"],
  9: ["freeze", "Freeze Blast"],
  10: ["smoke", "Smoke Pellet"],
  11: ["disruptor", "Disruptor: Freeze Override"],
  12: ["disruptor", "Disruptor"],
  13: ["freezecluster", "Freeze Cluster Grenade"]
};
function gadgetInfo(g) {
  const hud = String(g.hud == null ? "" : g.hud).trim();
  const hudKey = hud ? (GADGET_BY_HUD[hud] ? hud : GADGET_HUD_LOWER[hud.toLowerCase()]) : "";
  if (hudKey) return { icon: GADGET_BY_HUD[hudKey][0], name: GADGET_BY_HUD[hudKey][1] };
  const raw = String(g.name == null ? "" : g.name).trim();
  if (raw && raw.toLowerCase() !== "gadget") {
    const k = raw.toLowerCase().replace(/[^a-z]/g, "");
    for (const key of Object.keys(GADGET_BY_HUD)) {
      const v = GADGET_BY_HUD[key];
      if (key.toLowerCase() === k || v[1].toLowerCase().replace(/[^a-z]/g, "") === k) return { icon: v[0], name: v[1] };
    }
    return { icon: "generic", name: raw };
  }
  const byId = GADGET_BY_ID[Number(g.id)];
  if (byId) return { icon: byId[0], name: byId[1] };
  return { icon: "generic", name: "Gadget" };
}

// Real in-game HUD icons (cropped from the live gadget HUD) use .png. The few others still use .svg.
const GADGET_PNG = new Set(["batarang", "remote", "batclaw", "gel", "smoke", "sonic", "freeze", "line", "disruptor", "rec", "sequencer"]);

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const num = (v) => (v == null || isNaN(v) ? "–" : Math.round(Number(v)).toLocaleString());
const pct = (v, max) => (max > 0 ? Math.max(0, Math.min(100, (100 * Number(v)) / Number(max))) : 0);

function send(text) {
  if (status !== "connected" || !droiddeck.send(text)) {
    toast("Not connected");
    return false;
  }
  droiddeck.haptic(10);
  return true;
}

function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 1800);
}

function formatTime(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return h > 0 ? h + "h " + (m < 10 ? "0" : "") + m + "m" : m + "m";
}

function receive(raw) {
  const tab = raw.indexOf("\t");
  const topic = tab < 0 ? raw.trim() : raw.slice(0, tab);
  const payload = tab < 0 ? "" : raw.slice(tab + 1);
  if (topic === "STATE") {
    try { state = JSON.parse(payload); } catch (e) { return; }
    schedule();
  } else if (topic === "RESULT") {
    const parts = payload.split("\t");
    const ok = parts[1] === "ok";
    const message = parts.slice(2).join("\t") || parts[0];
    if (!ok || message) toast(message);
    if (ok && parts[0] === "mark") markedMarker = selectedMarker;
    if (ok && parts[0] === "clear") markedMarker = null;
    if (ok && state && state.inGame) schedule();
  }
}

function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; render(); });
}

droiddeck.onStatus((s) => {
  status = s;
  if (s !== "connected") { state = null; namesSent = false; }
  else { loadObjectiveText(); sendMapNames(); }
  if (s !== "port_busy") checkSetup();
  render();
});
droiddeck.onMessage(receive);

function renderWaiting() {
  let title = "Waiting for Arkham City";
  let hint = "Start the game. This page connects once Batman is in the city.";
  if (status === "port_busy") {
    title = "Port 24720 is busy";
    hint = "Another app is using the companion port. Close it and restart Arkham City.";
  } else if (status === "connected" && !state) {
    title = "Connecting to the game…";
    hint = "The link is open. Waiting for the first line from BmSDK.";
  } else if (status === "connected" && state && state.error) {
    title = "Game data error";
    hint = state.error;
  } else if (status === "connected" && state && state.loading) {
    title = "Loading…";
    hint = "The next area of Arkham City is loading.";
  } else if (status === "connected" && state && !state.inGame) {
    title = "Not in a story save";
    hint = "Load a save to see Batman. The page updates when the game starts.";
  }
  $("waiting-title").textContent = title;
  $("waiting-hint").textContent = hint;
}

function render() {
  const live = status === "connected" && state && state.inGame;
  $("waiting").hidden = !!live;
  $("app").hidden = !live;
  if (!live) {
    renderWaiting();
    return;
  }

  const s = state;
  $("area").textContent = areaName(s.area || s.levelName);
  $("combat").hidden = !s.inCombat;
  $("level").textContent = "Level " + num(s.level);

  const maxHp = Math.max(1, Number(s.maxHealth) || 0);
  $("hp-bar").style.width = pct(s.health, maxHp) + "%";
  $("hp-text").textContent = num(s.health) + " / " + num(maxHp);
  $("xp-bar").style.width = pct(s.xp, s.xpNext) + "%";
  $("xp-text").textContent = num(s.xp) + " / " + num(s.xpNext) + " XP";

  $("points").textContent = "Upgrade points: " + num(s.upgradePoints);
  $("story").textContent = "Story: " + num(s.storyPercent) + "%";
  $("time").textContent = formatTime(s.playTime);
  $("slot").textContent = s.saveSlot != null && s.saveSlot >= 0 ? "Save slot " + (Number(s.saveSlot) + 1) : "";

  $("primary").textContent = objectiveDisplay(s.primary) || "No primary objective";
  $("side").textContent = objectiveDisplay(s.side) || "No side objective";
  $("trophies").textContent = num(s.trophies);
  $("riddles").textContent = num(s.riddles);
  $("riddler-progress").textContent = num(s.riddlerProgress);
  $("pickups").textContent = num(s.pickups);
  $("reveals").textContent = num(s.reveals);
  $("ballistic").textContent = num(s.ballistic);
  $("melee").textContent = num(s.melee);
  $("bought").textContent = num(s.upgradesBought);

  const gadgets = Array.isArray(s.gadgets) ? s.gadgets : [];
  const key = JSON.stringify(gadgets) + "|" + s.currentGadget;
  if (key !== gadgetSig) {
    gadgetSig = key;
    $("gadget-empty").hidden = gadgets.length > 0;
    $("gadget-grid").innerHTML = gadgets.map((g) => {
      const info = gadgetInfo(g);
      const unlimited = !(g.maxAmmo > 0);
      const ammo = unlimited ? "∞" : num(g.ammo) + "/" + num(g.maxAmmo);
      const lvl = g.maxLevel > 0 ? "Lv " + num(g.level) + "/" + num(g.maxLevel) : "";
      const on = s.currentGadget != null && Number(s.currentGadget) === Number(g.id);
      return '<button class="gadget-btn' + (on ? " on" : "") + '" data-gadget="' + esc(g.id) + '" title="' + esc(info.name) + '">' +
        '<img src="icons/gadgets/' + esc(info.icon) + (GADGET_PNG.has(info.icon) ? '.png' : '.svg') + '" alt="" draggable="false">' +
        '<span class="g-name">' + esc(info.name) + "</span>" +
        '<span class="g-meta"><span class="g-ammo">' + esc(ammo) + "</span>" + (lvl ? " · " + esc(lvl) : "") + "</span></button>";
    }).join("");
  }

  updateMap(s);
}

$("tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-tab]");
  if (!b) return;
  for (const t of document.querySelectorAll("#tabs button")) t.classList.toggle("on", t === b);
  for (const s of document.querySelectorAll(".tab")) s.classList.toggle("on", s.id === b.dataset.tab);
  if (b.dataset.tab === "map") mapViewPos.ready = false;
  schedule();
});
$("map-views").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-mapview]");
  if (!b) return;
  mapView = b.dataset.mapview;
  mapT = { x: 0, y: 0, zoom: mapView === "near" ? MAP_ZOOM_MIN : 1 };
  if (mapView === "near" && mapViewPos.ready) mapHeading = mapViewPos.camYaw;
  for (const x of document.querySelectorAll("#map-views button")) x.classList.toggle("on", x === b);
  schedule();
});
$("gadget-grid").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-gadget]");
  if (b) send("gadget " + b.dataset.gadget);
});
$("detective").addEventListener("click", () => send("detective"));
$("map-full-btn").addEventListener("click", () => setFullscreen(!fullMap));

function setFullscreen(on) {
  fullMap = !!on;
  document.body.classList.toggle("map-full", fullMap);
  const btn = $("map-full-btn");
  if (btn) btn.textContent = fullMap ? "Exit full screen" : "Full screen";
  requestAnimationFrame(() => schedule());
}

// Shows which of the package's files are missing from the game folder, as far as the page can see.
async function checkSetup() {
  if (setupChecked || status === "connected" || !droiddeck.info || !droiddeck.info.gameFiles) return;
  setupChecked = true;
  const has = async (path) => {
    try {
      if (typeof droiddeck.readGameFile === "function") { await droiddeck.readGameFile(path); return true; }
    } catch (e) { return false; }
    try { return (await fetch(droiddeck.gameFileUrl(path))).ok; } catch (e) { return false; }
  };
  const missing = [];
  if (!(await has("BmGame/Mods/arkham-dual-screen/mod.toml"))) missing.push("<b>Arkham Dual Screen mod</b> is not in <code>BmGame/Mods</code>. Turn this package off and on again in DroidDeck.");
  if (!(await has("Binaries/Win32/plugins/BmSDK.Host.asi")) || !(await has("Binaries/Win32/sdk/BmSDK.dll"))) {
    missing.push("<b>BmSDK v0.22.0</b> is not in the game folder. Turn this package off and on again in DroidDeck to fetch it from its official release.");
  }
  if (!missing.length) return;
  $("setup").innerHTML = "<li>Still needed in the Arkham City folder:</li>" + missing.map((m) => "<li>• " + m + "</li>").join("") +
    "<li>Then start Arkham City. BmSDK writes its log to <code>Binaries/Win32/BmSDK.log</code>.</li>";
  $("setup").hidden = false;
}

// --- Map ---
// Markers come from the game's own map element list (BmGame/Config/MapItemsBackscreen.ini and DefaultGame.ini).
// Coordinates are Unreal units (1 unit = 1 cm). The player arrow uses the pawn's X, Y and yaw.
function parseMapText(text, out) {
  for (const raw of text.split(/\r?\n/)) {
    let m = /^\.MapElementList\s*=\s*\(MapName="([^"]+)",\s*Base=(\d+),\s*Count=(\d+)\)/.exec(raw);
    if (m) { out.ranges.push({ name: m[1], base: Number(m[2]), count: Number(m[3]) }); continue; }
    m = /^\.MapElementItemList\s*=\s*\((.*)\)/.exec(raw);
    if (!m) continue;
    const body = m[1];
    const str = (k) => { const r = new RegExp(k + '="([^"]*)"').exec(body); return r ? r[1] : ""; };
    const numk = (k) => { const r = new RegExp(k + "=(-?\\d+)").exec(body); return r ? Number(r[1]) : 0; };
    const tail = raw.slice(raw.indexOf(")"));
    const cm = /;\s*(\S+)/.exec(tail);
    out.items.push({ type: str("ItemType"), sub: str("ItemSubType"), name: str("ItemName"), x: numk("X"), y: numk("Y"), z: numk("Z"), tag: cm ? cm[1] : "" });
  }
}

function ensureStreetImage() {
  if (streetImg || streetFailed) return;
  const img = new Image();
  img.onload = () => { streetReady = true; schedule(); };
  img.onerror = () => { streetFailed = true; schedule(); };
  img.src = STREET_IMAGE;
  streetImg = img;
}

async function loadMapData() {
  if (mapLoadState !== "idle") return;
  mapLoadState = "loading";
  loadObjectiveText();
  ensureStreetImage();
  ensureIndoorImages();
  ensureMapIcons();
  try {
    if (typeof droiddeck.readGameFile !== "function") throw new Error("readGameFile is not available");
    const decoder = new TextDecoder("utf-8");
    const a = await droiddeck.readGameFile("BmGame/Config/MapItemsBackscreen.ini");
    const b = await droiddeck.readGameFile("BmGame/Config/DefaultGame.ini");
    const out = { items: [], ranges: [] };
    parseMapText(decoder.decode(a), out);
    parseMapText(decoder.decode(b), out);
    const groups = {};
    for (const r of out.ranges) if (!groups[r.name]) groups[r.name] = { name: r.name, items: [] };
    out.items.forEach((item, index) => {
      const r = out.ranges.find((r) => index >= r.base && index < r.base + r.count);
      const name = r ? r.name : "Ow";
      if (!groups[name]) groups[name] = { name, items: [] };
      groups[name].items.push(item);
    });
    mapGroups = groups;
    mapLoadState = "ready";
    sendMapNames();
  } catch (e) {
    mapLoadState = "error";
    mapError = "Map markers could not be read from BmGame/Config. The grid and your position still work.";
  }
  schedule();
}

// Send every map item name to the mod once. The mod checks the save's PickedUp_<name> flags.
function sendMapNames() {
  if (namesSent || status !== "connected" || !mapGroups) return;
  namesSent = true;
  const names = [];
  const seen = new Set();
  for (const key of Object.keys(mapGroups)) {
    for (const it of mapGroups[key].items) {
      const n = String(it.name || "");
      if (!n || seen.has(n)) continue;
      seen.add(n);
      names.push(n);
    }
  }
  let chunk = [], len = 0;
  const flush = () => {
    if (!chunk.length) return;
    send("names\t" + chunk.join(","));
    chunk = []; len = 0;
  };
  for (const n of names) {
    if (len + n.length + 1 > 420) flush();
    chunk.push(n);
    len += n.length + 1;
  }
  flush();
}

const GROUP_TITLES = { ow: "Arkham City", steel: "Steel Mill", museum: "Museum", under: "Underworld", church: "Church", court: "Courthouse", gcpd: "GCPD", baness: "Bane", madhatter: "Mad Hatter", nora: "Mr Freeze", zsasz: "Zsasz", pdlcow: "Harley Quinn's Revenge", pdlcin: "Harley Quinn's Revenge", pdlcsm: "Harley Quinn's Revenge", cw: "Catwoman" };

function pickGroup(s) {
  if (!mapGroups) return null;
  const lv = String(s.levelName || "").toUpperCase();
  const ar = String(s.area || "").toUpperCase();
  const byName = (n) => { const k = Object.keys(mapGroups).find((k) => k.toLowerCase() === n.toLowerCase()); return k ? mapGroups[k] : null; };
  const tryGroup = (n) => { const g = byName(n); return g && g.items.length ? g : null; };
  const cwGroup = () => {
    const g = byName("Cw");
    if (g && g.items.length) return g;
    if (!pickGroup.cwGroup) pickGroup.cwGroup = { name: "Cw", items: [] };
    return pickGroup.cwGroup;
  };
  const pdlcsmGroup = () => {
    const g = byName("Pdlcsm");
    if (g && g.items.length) return g;
    if (!pickGroup.pdlcsmGroup) pickGroup.pdlcsmGroup = { name: "Pdlcsm", items: [] };
    return pickGroup.pdlcsmGroup;
  };
  let g = null;
  if (lv.startsWith("CW") || ar.startsWith("CW") || lv.includes("CATWOMAN") || ar.includes("CATWOMAN")) g = cwGroup();
  else if (lv.includes("PDLCOW") || ar.includes("PDLCOW")) g = tryGroup("Pdlcow");
  else if (lv.includes("PDLCIN") || ar.includes("PDLCIN")) g = tryGroup("Pdlcin");
  else if (lv.includes("PDLCSM") || ar.includes("PDLCSM")) g = pdlcsmGroup();
  else if (lv.startsWith("OW")) g = tryGroup("Ow");
  else if (lv.includes("STEEL") || ar.includes("STEEL")) g = tryGroup("Steel");
  else if (lv.includes("MUSEUM") || ar.includes("MUSEUM")) g = tryGroup("Museum");
  else if (lv.includes("UNDER") || ar.includes("UNDERWORLD")) g = tryGroup("Under");
  else if (lv.includes("CHURCH") || ar.includes("CHURCH")) g = tryGroup("Church");
  else if (lv.includes("COURT") || ar.includes("COURT")) g = tryGroup("Court");
  else if (lv.includes("GCPD")) g = tryGroup("Gcpd");
  else if (lv.includes("BANE")) g = tryGroup("Baness");
  else if (lv.includes("HATTER")) g = tryGroup("Madhatter");
  else if (lv.includes("NORA") || lv.includes("FREEZE")) g = tryGroup("Nora");
  else if (lv.includes("ZSASZ")) g = tryGroup("Zsasz");
  if (g) return g;
  if (s.hasPos) {
    let best = null, bestD = Infinity;
    for (const k of Object.keys(mapGroups)) {
      for (const it of mapGroups[k].items) {
        const d = Math.hypot(it.x - s.x, it.y - s.y) + Math.abs(it.z - s.z) * 0.25;
        if (d < bestD) { bestD = d; best = mapGroups[k]; }
      }
    }
    if (best && best.items.length) return best;
  }
  return byName("Ow");
}

function mapColor(it) {
  if (it.type === "Objective") return "#ffd166";
  if (it.type === "ARTraining") return "#b58cf0";
  if (it.type === "PointOfInterest") return "#66d9d9";
  if (it.type === "CrimeScene") return "#cfd6de";
  if (it.type === "Riddle") {
    if (it.sub === "Breakable") return "#e0a34a";
    if (it.sub === "CCTV") return "#5aa7e8";
    if (it.sub === "CWPickup") return "#ef7fb5";
    return "#6fd08c";
  }
  return "#9aa3ad";
}

function mapIconName(it) {
  if (it.type === "Riddle") {
    if (it.sub === "Pickup") return "pickup";
    if (it.sub === "CWPickup") return "cw";
    if (it.sub === "Breakable") return "breakable";
    if (it.sub === "CCTV") return "";
    return "riddle";
  }
  if (it.type === "ARTraining") return "ar";
  if (it.type === "PointOfInterest") return "poi";
  if (it.type === "Objective") return "objective";
  return "";
}

function boundsOf(items, s) {
  const xs = items.map((i) => i.x);
  const ys = items.map((i) => i.y);
  if (s && s.hasPos) { xs.push(s.x); ys.push(s.y); }
  xs.sort((a, b) => a - b);
  ys.sort((a, b) => a - b);
  const at = (arr, f) => arr[Math.min(arr.length - 1, Math.max(0, Math.floor(f * (arr.length - 1))))];
  let x0 = at(xs, 0.02), x1 = at(xs, 0.98), y0 = at(ys, 0.02), y1 = at(ys, 0.98);
  if (x1 - x0 < 1500) { const c = (x0 + x1) / 2; x0 = c - 750; x1 = c + 750; }
  if (y1 - y0 < 1500) { const c = (y0 + y1) / 2; y0 = c - 750; y1 = c + 750; }
  const px = (x1 - x0) * 0.08, py = (y1 - y0) * 0.08;
  return { x0: x0 - px, x1: x1 + px, y0: y0 - py, y1: y1 + py };
}

function updateMap(s) {
  const tab = $("map");
  if (!tab || !tab.classList.contains("on")) return;
  if (mapLoadState === "idle") loadMapData();
  mapTargetPos.hasPos = !!s.hasPos;
  if (s.hasPos) {
    mapTargetPos.x = Number(s.x) || 0;
    mapTargetPos.y = Number(s.y) || 0;
    mapTargetPos.z = Number(s.z) || 0;
    mapTargetPos.yaw = ((Number(s.yaw) || 0) % 360 + 360) % 360;
    // Near view turns with the camera direction (camYaw); older mods do not send it.
    const cy = Number(s.camYaw);
    mapTargetPos.camYaw = s.camYaw != null && isFinite(cy) ? ((cy % 360) + 360) % 360 : mapTargetPos.yaw;
    if (!mapViewPos.ready) {
      mapViewPos.x = mapTargetPos.x;
      mapViewPos.y = mapTargetPos.y;
      mapViewPos.z = mapTargetPos.z;
      mapViewPos.yaw = mapTargetPos.yaw;
      mapViewPos.camYaw = mapTargetPos.camYaw;
      mapViewPos.ready = true;
      mapHeading = mapViewPos.camYaw;
      mapRot = mapView === "near" ? (360 - mapHeading) % 360 : 0;
    }
  } else {
    mapViewPos.ready = false;
  }
  drawMap(s);
  if (!mapAnimId) { mapLastFrame = 0; mapAnimId = requestAnimationFrame(mapAnimFrame); }
}

function mapAnimFrame(ts) {
  mapAnimId = 0;
  if (!state || status !== "connected" || !$("map").classList.contains("on")) return;
  const dt = Math.min(0.1, mapLastFrame ? (ts - mapLastFrame) / 1000 : 1 / 60);
  mapLastFrame = ts;
  let moving = false;
  const pos = mapViewPos;
  if (mapTargetPos.hasPos && pos.ready) {
    const kp = 1 - Math.exp(-dt / MAP_FOLLOW_TAU);
    const kt = 1 - Math.exp(-dt / MAP_TURN_TAU);
    const step = (cur, tgt, eps) => {
      const d = tgt - cur;
      if (Math.abs(d) <= eps) return tgt;
      moving = true;
      return cur + d * kp;
    };
    pos.x = step(pos.x, mapTargetPos.x, 1);
    pos.y = step(pos.y, mapTargetPos.y, 1);
    pos.z = step(pos.z, mapTargetPos.z, 10);
    let dyaw = ((mapTargetPos.yaw - pos.yaw + 540) % 360) - 180;
    if (Math.abs(dyaw) <= 0.3) pos.yaw = mapTargetPos.yaw;
    else { pos.yaw = (pos.yaw + dyaw * kt + 360) % 360; moving = true; }
    let dcam = ((mapTargetPos.camYaw - pos.camYaw + 540) % 360) - 180;
    if (Math.abs(dcam) <= 0.3) pos.camYaw = mapTargetPos.camYaw;
    else { pos.camYaw = (pos.camYaw + dcam * kt + 360) % 360; moving = true; }
  }
  let targetRot = 0;
  if (mapView === "near" && mapTargetPos.hasPos && pos.ready) {
    // Small turns do not turn the map; only the arrow moves. A turn past the
    // dead band sets a new map heading, and the map eases to it.
    const dh = ((pos.camYaw - mapHeading + 540) % 360) - 180;
    if (Math.abs(dh) >= MAP_TURN_DEADBAND) { mapHeading = pos.camYaw; moving = true; }
    targetRot = (360 - mapHeading) % 360;
  }
  let drot = ((targetRot - mapRot + 540) % 360) - 180;
  if (Math.abs(drot) <= 0.15) mapRot = targetRot;
  else {
    const kt = 1 - Math.exp(-dt / MAP_TURN_TAU);
    mapRot = (mapRot + drot * kt + 360) % 360;
    moving = true;
  }
  drawMap(state);
  if (moving) mapAnimId = requestAnimationFrame(mapAnimFrame);
  else mapLastFrame = 0;
}

function mapTypeLabel(it) {
  const t = it.type || "Map";
  const sub = it.sub || "";
  if (t === "Riddle") {
    if (sub === "Breakable") return "Riddler · Breakable";
    if (sub === "CCTV") return "Riddler · Camera";
    if (sub === "CWPickup") return "Catwoman pickup";
    if (sub === "Pickup") return "Riddler · Trophy";
    return sub ? "Riddler · " + sub : "Riddler";
  }
  return sub ? t + " · " + sub : t;
}

// The marker files use codes such as OWE_Pickup_18. The card shows the in-game
// name of the marker and its area instead of that code.
function mapItemTitle(it) {
  const t = it.type || "";
  const sub = it.sub || "";
  if (t === "Riddle") {
    if (sub === "Pickup") return "Riddler Trophy";
    if (sub === "CWPickup") return "Catwoman Trophy";
    if (sub === "Breakable") return "Riddler Breakable";
    if (sub === "CCTV") return "Riddler Camera";
    return sub ? "Riddler · " + sub : "Riddler Riddle";
  }
  if (t === "PointOfInterest") {
    const n = String(it.name || "");
    if (/RiddlerPOI/i.test(n)) return "Riddler";
    if (/MadHatter/i.test(n)) return "Mad Hatter";
    if (/Bane/i.test(n)) return "Bane";
    if (/Hush/i.test(n)) return "Hush";
    if (/Deadshot/i.test(n)) return "Deadshot";
    if (/IcebergLounge/i.test(n)) return "Iceberg Lounge";
    return "Point of Interest";
  }
  if (t === "ARTraining") return "AR Training";
  if (t === "CrimeScene") return "Crime Scene";
  if (t === "Objective") return objectiveName(it);
  return mapTypeLabel(it);
}

// Real in-game objective text from BmGame/Localization/INT/Frontend.int, [Objectives].
// The mod sends codes such as Frontend.Objectives.PDLC_CH1_Main_1. The page also reads
// Frontend.int at run time, so new or changed objective text comes from the game file.
const OBJECTIVE_TEXT = {
  "ARTrainingCompleted": "AR TRAINING",
  "ARTrainingCompleted1": "Complete 3 more AR training challenges to unlock Grapnel Boost upgrade",
  "ARTrainingCompleted2": "Complete 2 more AR training challenges to unlock Grapnel Boost upgrade",
  "ARTrainingCompleted3": "Complete 1 more AR training challenges to unlock Grapnel Boost upgrade",
  "ARTrainingCompleted5": "Advanced AR training 1 completed",
  "ARTrainingCompleted6": "Advanced AR training 2 completed",
  "ARTrainingCompleted7": "Advanced AR training 3 completed",
  "ARTrainingCompleted8": "Advanced AR training 4 completed",
  "ARTrainingGrapnelDeployed": "Grapnel Boost upgrade deployed to Arkham City",
  "ARTrainingNewExercise": "New AR training downloaded from Batcomputer",
  "ARTrainingOnline": "BATCOMPUTER UPDATE",
  "ARTrainingOnlineDesc": "AR training online",
  "CH0_Main_Climb": "Climb to the top of the ACE Chemicals building to collect your equipment",
  "CH0_Main_Escape": "Escape custody",
  "CH0_startclimb": "Climb to higher ground to contact Alfred",
  "CH1_Main_1_SaveCatwoman": "Save Catwoman from Two-Face",
  "CH1_Sub_1_FindCourt": "Locate and enter Two-Face's Courthouse",
  "CH2_Main_FindJoker": "Interrogate Joker to uncover Protocol Ten",
  "CH2_Sub_1_Crime1": "Scan the crime scene for ballistic evidence",
  "CH2_Sub_2_Trail1": "Locate the source of the sniper shot",
  "CH2_Sub_3_Crime2": "Scan the sniper rifle for forensic evidence",
  "CH2_Sub_4_Trail2": "Track down the source of the radio signal to locate Joker",
  "CH2_Sub_5_Steel": "Access the Sionis Steel Mill through the main chimney",
  "CH2_Sub_6_Doc": "Save the doctor from Joker's thugs",
  "CH2_Sub_7_Office": "Break into Joker's office in the Loading Bay",
  "CH2_Sub_8_Crane": "Bypass Harley's crane override control",
  "CH3_Main_0_Collect_Grapple_Boost": "Collect the prototype Grapnel Boost",
  "CH3_Main_1_LocateMr_Freeze": "Locate Mister Freeze and recover the cure",
  "CH3_Main_2_Stop_Penguin": "Confront Penguin in the Iceberg Lounge",
  "CH3_Main_Grundy": "Defeat Solomon Grundy",
  "CH3_Sub_1_Follow_trail_GCPD": "Track Freeze's location by identifying the coldest point in Arkham City",
  "CH3b_Main_1_Rescue_Freeze": "Rescue Mister Freeze from Penguin in the Museum",
  "CH3b_Sub_2_Destroy_jammer_devices": "Disable Penguin's Communications Disruptors",
  "CH3b_Sub_3_Destroy_Final_Jammer": "Disable Penguin's Final Communications Disruptor underground",
  "CH3b_Sub_5_Rescue_all_GCPD": "Rescue remaining undercover GCPD officers in the Museum",
  "CH3b_Sub_7_Collect_FreezeSuit_Override": "Collect the security override from Freeze's suit to disable the Freeze Gun",
  "CH4_Main_Obtain_the_blood_of_Ras_al_Ghul": "Locate Rā's al Ghūl and retrieve a sample of his blood",
  "CH4_Sub_1_Collect_supplies": "Collect supplies at the ????",
  "CH4_Sub_1_Ninja_Band": "Scan assassin's bandages for evidence",
  "CH4_Sub_1_Ninja_Chase": "Catch assassin and plant tracking device",
  "CH4_Sub_1_Ninja_Tracker": "Follow assassin using tracker device to locate Rā's al Ghūl",
  "CH4_Sub_1_Ninja_blood": "Scan the assassin's blood to create a forensics trail to track her down",
  "CH4_Sub_2_Enter_Underworld": "Enter the Gotham Underground",
  "CH4_Sub_2_Ninja_blood": "Track the assassin's blood trail to uncover the location of Rā's al Ghūl",
  "CH4_Sub_3_Challenge_of_Demon": "Complete the Challenges of the Demon",
  "CH4_Sub_4_Defeat_demons_head": "Defeat the Demon's Head",
  "CH4_Sub_5_Scan_Robot": "Reconstruct video data from the Mechanical Guardian",
  "CH4_Sub_6_Find_More_Robots": "Locate more Mechanical Guardians to fully reconstruct the video data",
  "CH4_Sub_7_Secret_Door": "Locate the secret entrance using the video data",
  "CH5_Main_Freeze": "Defeat Mister Freeze",
  "CH5_Main_Manufacture_the_Cure": "Manufacture the cure",
  "CH5_Main_Rescue_Sharp": "Interrogate Quincy Sharp for information on Hugo Strange",
  "CH5_Sub_1_Return_to_GCPD": "Return to the GCPD lab to deliver the blood of Rā's al Ghūl to Mister Freeze",
  "CH6_Main_Get_Cure": "Retrieve the cure from Joker",
  "CH6_Main_Rescue_VV": "Rescue Vicki Vale from chopper crash site",
  "CH6_Sub_1_Infiltrate_Steel": "Infiltrate the Steel Mill",
  "CH6_Sub_2_Get_to_Office": "Locate Joker in the Steel Mill",
  "CH7_Main_Stop_Airstrikes": "Breach Wonder Tower observation deck to stop Protocol Ten",
  "CH7_Sub_1_Primary_Tyger_Helicopter": "Scan the TYGER helicopters to locate the Master Control Program",
  "CH7_Sub_2_Retrieve_Tyger_Security_Codes": "Retrieve Master Control Program transmitter from Primary Helicopter",
  "CH7_Sub_3_Main_Entrance": "Gain access to Wonder Tower",
  "CH7_Sub_4_Access_Tower": "Gain access to Wonder Tower",
  "CH8_Main_1_Talia": "Follow tracker to save Talia from Joker",
  "CH8_Main_2_Cure": "Get cure from Joker",
  "CH8_Main_3_Stop_Joker": "Get the cure from Joker and stop him from becoming immortal",
  "CH8_Main_Clayface": "Defeat Clayface",
  "CH8_Sub_1_Track_Talia": "Follow tracker to save Talia from Joker",
  "CW2_Main_Ivy": "Convince Poison Ivy to use her plants to access the Confiscated Goods Vault",
  "CW2_Sub_Gadgets": "Retrieve equipment from Catwoman's hideout",
  "CW2_Sub_Lair": "Break into Poison Ivy's lair",
  "CW3_Main_Batman": "Rescue Batman from the Steel Mill wreckage",
  "CW3_Main_Break_In_Storage": "Break into the Confiscated Goods Vault",
  "CW3_Main_Break_In_Vault": "Break into the main vault to collect the loot",
  "CW3_Main_Escape": "Escape Arkham City with the loot",
  "CW3_Sub_Pickpocket": "Pickpocket three key cards from the TYGER guards without being seen or heard",
  "CW3_Sub_Unlock_Vault": "Return to the security room to unlock the vault",
  "CW9_Main_Loot": "Beat up the Two-Face thugs in Arkham City to retrieve Catwoman's loot",
  "CW9_Main_TwoFace": "Retrieve Catwoman's loot from Two-Face in the Museum",
  "CW9_Main_Valuables": "Retrieve Catwoman's loot from her hideout and leave Arkham City",
  "NewIncidentDetected": "BATCOMPUTER UPDATE",
  "NewIncidentDetectedDesc": "New side mission identified",
  "PDLC_CH1_Main_1": "Investigate the disappearance of Batman. He was rescuing the GCPD officers from Harley Quinn when contact was lost",
  "PDLC_CH2_Main_1": "Rescue the GCPD officers from Harley Quinn",
  "PDLC_CH2_Sub_1": "REMOVE OBJECTIVE",
  "PDLC_CH2_Sub_2": "The cop was ambushed outside the Steel Mill. Investigate the area for forensic evidence.",
  "PDLC_CH2_Sub_3": "Scan the ambush site for forensic evidence",
  "PDLC_CH2_Sub_4": "Follow the blood trail to find the missing GCPD officer",
  "PDLC_CH2_Sub_5": "Interrogate Harley's three trusted henchmen to obtain the security codes, allowing access to her secret base",
  "PDLC_CH2_Sub_6": "Access Harley's secret base",
  "PDLC_CH3_Main_1": "Save Batman from Harley Quinn",
  "PDLC_CH3_Sub_0": "REMOVE OBJECTIVE",
  "PDLC_CH3_Sub_1": "Obtain the key card from Harley to release Batman",
  "PDLC_CH3_Sub_2": "Return to Joker's Shrine and release Batman",
  "PDLC_CH4_Main_1": "Defuse the bombs Harley Quinn planted throughout the Shipyard",
  "PDLC_CH4_Main_2": "Return to Joker's Shrine and stop Harley Quinn",
  "PDLC_CH4_Sub_1": "REMOVE OBJECTIVE",
  "PDLC_CH4_Sub_2": "REMOVE OBJECTIVE",
  "VS_Main_1_Tune_In": "Tune into Riddler",
  "VS_Main_2_Save_Hostage": "Save the hostage from Riddler"
};
const OBJECTIVE_MARKER_KEYS = {
  "Court_CH2_Bullet": "CH2_Sub_1_Crime1",
  "GCPD_CH5_Return": "CH5_Sub_1_Return_to_GCPD",
  "Museum_CH3b_Override": "CH3b_Sub_7_Collect_FreezeSuit_Override",
  "OW_C5_Grapple_Boost": "CH3_Main_0_Collect_Grapple_Boost",
  "OW_CH7_Access_Tower_Near": "CH7_Sub_4_Access_Tower",
  "OW_CH7_Access_Tower": "CH7_Sub_4_Access_Tower",
  "CH1_Find_Courthouse": "CH1_Sub_1_FindCourt",
  "OW_CH2_Bullet": "CH2_Sub_1_Crime1",
  "OW_CH2_Steel_Chimney": "CH2_Sub_5_Steel",
  "OW_CW2_Sub_Lair": "CW2_Sub_Lair",
  "OW_CW2_Sub_Gadgets": "CW2_Sub_Gadgets",
  "OW_CH3_Rescue_Freeze": "CH3b_Main_1_Rescue_Freeze",
  "OW_CH3_Rescue_Freeze_Silent": "CH3b_Main_1_Rescue_Freeze",
  "OW_CH3_Final_Jammer_Entrance": "CH3b_Sub_3_Destroy_Final_Jammer",
  "OW_CH4_Sub_1_Ninja_Band_OM": "CH4_Sub_1_Ninja_Band",
  "Ch4_OW_Museum_Exit_Ninja_Blood": "CH4_Sub_1_Ninja_blood",
  "OW_Ch4_Ninja_Hint": "CH4_Sub_1_Ninja_Tracker",
  "OW_Ch5_Rescue_Sharp": "CH5_Main_Rescue_Sharp",
  "OW_Ch5_GCPD_Return": "CH5_Sub_1_Return_to_GCPD",
  "OW_Rescue_VV": "CH6_Main_Rescue_VV",
  "OW_CW3_Main_Break_In_Storage": "CW3_Main_Break_In_Storage",
  "OW_Ch6_Steel_Rear_Entrance": "CH6_Sub_1_Infiltrate_Steel",
  "OW_Ch6_Infiltrate_Steel_Chim": "CH6_Sub_1_Infiltrate_Steel",
  "OW_CW9_Main_TwoFace": "CW9_Main_TwoFace",
  "OW_CW9_Main_Valuables": "CW9_Main_Valuables",
  "Steel_CH6_Office": "CH6_Sub_2_Get_to_Office",
  "Steel_CH2_Sub_7_Office": "CH2_Sub_7_Office",
  "Steel_Ch2_Sub_6_Doc": "CH2_Sub_6_Doc",
  "Steel_CH2_Crane": "CH2_Sub_8_Crane",
  "Under_CH7_Main_Stop_Airstrikes": "CH7_Main_Stop_Airstrikes"
};
const OBJECTIVE_MARKER_LABELS = {
  "PDLC_Thug1": "Interrogation target 1",
  "PDLC_Thug2": "Interrogation target 2",
  "PDLC_Thug3": "Interrogation target 3"
};
let objectiveTextLoaded = false;

function objectiveKey(v) {
  let k = String(v == null ? "" : v).trim();
  if (!k) return "";
  k = k.replace(/^"+|"+$/g, "");
  const dot = k.lastIndexOf(".");
  if (dot >= 0) k = k.slice(dot + 1);
  if (!k || /^(none|0)$/i.test(k)) return "";
  return k;
}
function objectiveLookup(key) {
  if (!key) return undefined;
  if (Object.prototype.hasOwnProperty.call(OBJECTIVE_TEXT, key)) return OBJECTIVE_TEXT[key];
  const low = key.toLowerCase();
  const hit = Object.keys(OBJECTIVE_TEXT).find((k) => k.toLowerCase() === low);
  if (hit) return OBJECTIVE_TEXT[hit];
  const mapped = OBJECTIVE_MARKER_KEYS[key] || Object.keys(OBJECTIVE_MARKER_KEYS).find((k) => k.toLowerCase() === low);
  if (mapped) {
    const mk = OBJECTIVE_MARKER_KEYS[mapped];
    if (Object.prototype.hasOwnProperty.call(OBJECTIVE_TEXT, mk)) return OBJECTIVE_TEXT[mk];
  }
  if (OBJECTIVE_MARKER_LABELS[key]) return OBJECTIVE_MARKER_LABELS[key];
  return undefined;
}
function objectiveClean(v) {
  return String(v == null ? "" : v).replace(/\\n/g, " ").replace(/\s+/g, " ").trim();
}
function objectiveIsRemoved(v) {
  const raw = objectiveLookup(objectiveKey(v));
  return raw !== undefined && /^REMOVE OBJECTIVE$/i.test(objectiveClean(raw));
}
// Turn a game objective code such as Frontend.Objectives.PDLC_CH1_Main_1 into the
// real in-game text. An empty value or REMOVE OBJECTIVE placeholder becomes "".
function objectiveDisplay(v) {
  const orig = String(v == null ? "" : v).trim();
  if (!orig) return "";
  const key = objectiveKey(orig);
  if (!key) return "";
  const raw = objectiveLookup(key);
  if (raw !== undefined) {
    const t = objectiveClean(raw);
    if (!t || /^REMOVE OBJECTIVE$/i.test(t)) return "";
    return t;
  }
  if (/\s/.test(orig)) return orig; // already readable text from an older mod
  return key.replace(/^OW_/i, "").replace(/_(Main|Sub)_/gi, " ").replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim() || orig;
}
function parseObjectiveInt(text) {
  const lines = String(text || "").split(/\r?\n/);
  let inside = false, changed = false;
  for (const line of lines) {
    const t = line.trim();
    if (t.startsWith("[")) { inside = t === "[Objectives]"; continue; }
    if (!inside || !t || t.startsWith(";") || t.startsWith("//")) continue;
    const eq = t.indexOf("=");
    if (eq <= 0) continue;
    const k = t.slice(0, eq).trim();
    const val = t.slice(eq + 1).trim();
    if (k && val) { OBJECTIVE_TEXT[k] = val; changed = true; }
  }
  return changed;
}
async function loadObjectiveText() {
  if (objectiveTextLoaded || typeof droiddeck.readGameFile !== "function") return;
  objectiveTextLoaded = true;
  try {
    const buf = await droiddeck.readGameFile("BmGame/Localization/INT/Frontend.int");
    const bytes = new Uint8Array(buf);
    let text = new TextDecoder("utf-16le").decode(bytes);
    if (!text.includes("[Objectives]")) text = new TextDecoder("utf-8").decode(bytes);
    if (parseObjectiveInt(text) && state) schedule();
  } catch (e) {
    // Keep the built-in Frontend.int text when the file cannot be read.
  }
}
function objectiveName(it) {
  const n = String(it.name || "");
  if (OBJECTIVE_MARKER_LABELS[n]) return OBJECTIVE_MARKER_LABELS[n];
  const key = OBJECTIVE_MARKER_KEYS[n] || n;
  const t = objectiveDisplay(key);
  if (t) return t;
  if (OBJECTIVE_MARKER_KEYS[n] || objectiveLookup(objectiveKey(n)) !== undefined) return "";
  return n.replace(/^OW_/i, "").replace(/_(Main|Sub)_/gi, " ").replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim() || "Objective";
}

// Objective markers come from the game files as a full list for the whole story.
// The mod sends the objective names that are active now (state.objectives), so
// old and future steps stay hidden. When the story is over the list is empty.
function objectiveVisible(it, s) {
  if (it.type !== "Objective") return true;
  if (it && it.type === "Objective" && !objectiveName(it)) return false;
  if (!s || !Array.isArray(s.objectives)) return true;
  const list = s.objectives.map((v) => String(v || "").trim().toLowerCase()).filter(Boolean);
  const name = String(it.name || "").toLowerCase();
  const tag = String(it.tag || "").toLowerCase();
  if (list.length) {
    if (list.some((a) => a === name || (tag && a === tag))) return true;
    if (tag && list.some((a) => a.length > 2 && (tag.startsWith(a) || a.startsWith(tag)))) return true;
    if (list.some((a) => a.length > 4 && (name.startsWith(a + "_") || a.startsWith(name + "_")))) return true;
    return false;
  }
  // Empty active list: hide story objectives unless the game still reports an active objective text.
  return !!String(s.primary || "").trim() || !!String(s.side || "").trim();
}

const MAP_AREA_BY_PREFIX = {
  OWA: "Park Row",
  OWB: "Amusement Mile",
  OWC: "Industrial District",
  OWE: "The Bowery"
};
function mapItemArea(it, groupTitle) {
  const n = String(it.name || "");
  const prefix = n.split("_")[0];
  const area = MAP_AREA_BY_PREFIX[prefix];
  if (area) return area;
  if (groupTitle && groupTitle !== "Arkham City") return groupTitle;
  if (/^(SS|ARChallenge|ArkhamBully|Ch\d)/i.test(n)) return groupTitle || "Arkham City";
  return groupTitle || "Arkham City";
}

function renderSelection() {
  const el = $("map-sel");
  if (!el) return;
  if (!selectedMarker) { el.hidden = true; return; }
  const g = state && mapGroups ? pickGroup(state) : null;
  const groupTitle = g ? (GROUP_TITLES[g.name.toLowerCase()] || g.name) : "Arkham City";
  $("map-sel-name").textContent = mapItemTitle(selectedMarker);
  $("map-sel-kind").textContent = mapItemArea(selectedMarker, groupTitle);
  el.hidden = false;
}

function drawMap(s) {
  const wrap = $("map-wrap"), cv = $("map-canvas");
  if (!wrap || !cv || !wrap.clientWidth || !wrap.clientHeight) return;
  const w = wrap.clientWidth, h = wrap.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#0b0f14";
  ctx.fillRect(0, 0, w, h);

  const group = pickGroup(s);
  const allItems = group ? group.items : [];
  // The mod sends PickedUp flag names (for example OWA_Pickup_26). Hide those items.
  const done = new Set(Array.isArray(s.collected) ? s.collected.map((n) => String(n)) : []);
  // Side-story points of interest are not collectibles; the mod checks their save flags.
  const poiDone = new Set(Array.isArray(s.poiDone) ? s.poiDone.map((n) => String(n)) : []);
  // ThugAss entries are possible random street-crime spots (Acts of Violence), not fixed goals.
  // The game shows one only while thugs are there, so hide the static spots to avoid false marks.
  const isHidden = (it) => !it || it.type === "ThugAss" || done.has(it.name) || poiDone.has(it.name) || !objectiveVisible(it, s);
  const items = allItems.filter((it) => !isHidden(it));
  const hidden = isHidden;
  if (hidden(selectedMarker)) selectedMarker = null;
  if (hidden(markedMarker)) markedMarker = null;
  const hasPos = !!s.hasPos;
  const pos = hasPos ? mapViewPos : { x: 0, y: 0, z: 0, yaw: 0, camYaw: 0 };
  const near = mapView === "near" || !group;
  // Areas with no drawing of their own (side-story rooms such as Bane, Mad Hatter, Mr Freeze and Zsasz)
  // use the Arkham City street map, because their markers are in Arkham City world coordinates.
  const hasIndoor = !!group && !!INDOOR_MAPS[group.name.toLowerCase()];
  const indoor = hasIndoor ? indoorImageFor(group) : null;
  const isCity = !hasIndoor && streetReady && !!streetImg;
  const bg = indoor || (isCity ? { cal: STREET, img: streetImg } : null);
  const gk = (group ? group.name : "") + "|" + (near ? "near" : "area");
  if (gk !== mapGroupKey) { mapGroupKey = gk; mapT = { x: 0, y: 0, zoom: near ? MAP_ZOOM_MIN : 1 }; }

  // Base mapping: screen right = +world Y, screen up = +world X.
  // Then the map turns by mapRot around the canvas center, then finger pan/zoom.
  let cxY = 0, cxX = 0, slopeX = 1, slopeY = -1, baseX = w / 2, baseY = h / 2;
  if (near) {
    const radius = 6000;
    const center = items.length ? items[0] : (allItems.length ? allItems[0] : null);
    cxY = hasPos ? pos.y : (center ? center.y : 0);
    cxX = hasPos ? pos.x : (center ? center.x : 0);
    const sc = (Math.min(w, h) * 0.5 - 26) / radius;
    slopeX = sc; slopeY = -sc;
    baseX = w / 2 - cxY * sc;
    baseY = h / 2 + cxX * sc;
  } else if (bg) {
    // Fit the whole in-game street map or indoor drawing into the canvas.
    const m = bg.cal;
    const k = Math.min((w - 16) / m.w, (h - 16) / m.h);
    const ox = (w - m.w * k) / 2;
    const oy = (h - m.h * k) / 2;
    slopeX = m.a * k; slopeY = -m.a * k;
    baseX = ox + m.u0 * k;
    baseY = oy + m.v0 * k;
  } else {
    const b = boundsOf(items, hasPos ? pos : s);
    cxY = (b.y0 + b.y1) / 2;
    cxX = (b.x0 + b.x1) / 2;
    const spanH = Math.max(1500, b.y1 - b.y0);
    const spanV = Math.max(1500, b.x1 - b.x0);
    const sc = Math.min((w - 28) / spanH, (h - 28) / spanV);
    slopeX = sc; slopeY = -sc;
    baseX = w / 2 - cxY * sc;
    baseY = h / 2 + cxX * sc;
  }
  const basePx = (Y) => baseX + slopeX * Y;
  const basePy = (X) => baseY + slopeY * X;

  const cx0 = w / 2, cy0 = h / 2;
  const tx = mapT.x, ty = mapT.y, z = mapT.zoom;
  const rotRad = mapRot * Math.PI / 180;
  const cosR = Math.cos(rotRad), sinR = Math.sin(rotRad);
  // World (X, Y) to canvas pixel: rotation around the canvas center, pan and zoom.
  const pt = (X, Y) => {
    const dx = basePx(Y) - cx0, dy = basePy(X) - cy0;
    return [
      cx0 + tx + z * (dx * cosR - dy * sinR),
      cy0 + ty + z * (dx * sinR + dy * cosR)
    ];
  };
  const worldTransform = (c) => {
    c.translate(cx0 + tx, cy0 + ty);
    c.scale(z, z);
    c.rotate(rotRad);
    c.translate(-cx0, -cy0);
  };

  if (bg) {
    // Draw the captured in-game street map or the rendered indoor drawing using its world calibration.
    const m = bg.cal;
    const yL = (0 - m.u0) / m.a, yR = (m.w - m.u0) / m.a;
    const xT = (m.v0 - 0) / m.a, xB = (m.v0 - m.h) / m.a;
    ctx.save();
    worldTransform(ctx);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(bg.img, basePx(yL), basePy(xT), (yR - yL) * slopeX, (xB - xT) * slopeY);
    ctx.restore();
  } else {
    // World grid, drawn in base coordinates inside the same transform as the map.
    ctx.save();
    worldTransform(ctx);
    ctx.lineWidth = 1 / z;
    ctx.strokeStyle = "rgba(255,255,255,0.045)";
    ctx.beginPath();
    const sxAbs = Math.abs(slopeX) * z, syAbs = Math.abs(slopeY) * z;
    const halfDiag = Math.hypot(w, h) / 2;
    const spanY = halfDiag / Math.max(1e-6, sxAbs);
    const spanX = halfDiag / Math.max(1e-6, syAbs);
    const stepY = sxAbs * 1000 > 120 ? 5000 : sxAbs * 1000 > 50 ? 2000 : 500;
    const stepX = syAbs * 1000 > 120 ? 5000 : syAbs * 1000 > 50 ? 2000 : 500;
    // World point under the canvas center (accounts for pan, zoom and rotation).
    const vdx = (cx0 - tx / z) - cx0, vdy = (cy0 - ty / z) - cy0;
    const wbdx = vdx * cosR + vdy * sinR, wbdy = -vdx * sinR + vdy * cosR;
    const wcY = (cx0 + wbdx - baseX) / slopeX;
    const wcX = (cy0 + wbdy - baseY) / slopeY;
    for (let gy = Math.floor((wcY - spanY) / stepY) * stepY; gy <= wcY + spanY; gy += stepY) {
      const x = basePx(gy);
      ctx.moveTo(x, basePy(wcX - spanX));
      ctx.lineTo(x, basePy(wcX + spanX));
    }
    for (let gx = Math.floor((wcX - spanX) / stepX) * stepX; gx <= wcX + spanX; gx += stepX) {
      const y = basePy(gx);
      ctx.moveTo(basePx(wcY - spanY), y);
      ctx.lineTo(basePx(wcY + spanY), y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Range rings in the centered view
  if (near) {
    const [c0x, c0y] = pt(cxX, cxY);
    const baseScale = Math.abs(slopeX) * z;
    ctx.strokeStyle = "rgba(217,164,65,0.22)";
    ctx.fillStyle = "rgba(200,208,216,0.55)";
    ctx.font = "10px system-ui, sans-serif";
    for (const r of [2000, 4000]) {
      ctx.beginPath();
      ctx.arc(c0x, c0y, r * baseScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillText(Math.round(r / 100) + " m", c0x + 4, c0y - r * baseScale + 11);
    }
  }

  // Map markers: real in-game glyphs where available, colored dots for the rest.
  mapHits = [];
  const cityYMin = (0 - STREET.u0) / STREET.a, cityYMax = (STREET.w - STREET.u0) / STREET.a;
  const cityXMin = (STREET.v0 - STREET.h) / STREET.a, cityXMax = (STREET.v0 - 0) / STREET.a;
  const iconSize = near ? 22 : 17;
  for (const it of items) {
    if (isCity && bg && !near && (it.y < cityYMin || it.y > cityYMax || it.x < cityXMin || it.x > cityXMax)) continue;
    const [x, y] = pt(it.x, it.y);
    if (x < -12 || y < -12 || x > w + 12 || y > h + 12) continue;
    const far = near && hasPos && Math.abs(it.z - pos.z) > 2500;
    ctx.globalAlpha = far ? 0.3 : (near ? 0.95 : 0.9);
    const iconName = mapIconName(it);
    const img = iconName ? MAP_ICONS[iconName] : null;
    if (img && img.complete && img.naturalWidth > 0) {
      const sz = far ? iconSize * 0.75 : iconSize;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, x - sz / 2, y - sz / 2, sz, sz);
    } else {
      ctx.fillStyle = mapColor(it);
      ctx.beginPath();
      ctx.arc(x, y, near ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (x >= 0 && y >= 0 && x <= w && y <= h) mapHits.push({ it: it, x: x, y: y });
  }
  ctx.globalAlpha = 1;

  // Rings for the marker marked in the game and the selected marker
  for (const hit of mapHits) {
    if (hit.it === markedMarker) {
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hit.x, hit.y, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (hit.it === selectedMarker) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hit.x, hit.y, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(hit.x, hit.y - 14, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Batman: arrow points where he faces. yaw 0 = +X = up on the map, yaw 90 = +Y = right.
  if (hasPos) {
    const [x, y] = pt(pos.x, pos.y);
    const ang = (pos.yaw - 90 + mapRot) * Math.PI / 180;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = "#f0c35c";
    ctx.strokeStyle = "#1a1408";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, 7);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "rgba(240,195,92,0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.stroke();
  }

  // North badge in Near view, pinned to the edge of the map in the north direction.
  if (mapView === "near" && hasPos) {
    const dirX = Math.sin(rotRad), dirY = -Math.cos(rotRad);
    const pad = 14;
    let dist = Infinity;
    if (Math.abs(dirX) > 1e-6) dist = Math.min(dist, ((dirX > 0 ? w - pad : pad) - cx0) / dirX);
    if (Math.abs(dirY) > 1e-6) dist = Math.min(dist, ((dirY > 0 ? h - pad : pad) - cy0) / dirY);
    if (!isFinite(dist)) dist = 0;
    const nx = cx0 + dirX * dist;
    const ny = cy0 + dirY * dist;
    ctx.fillStyle = "rgba(16,21,27,0.82)";
    ctx.strokeStyle = "rgba(240,195,92,0.6)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(nx, ny, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f0c35c";
    ctx.font = "700 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", nx, ny + 0.5);
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
  }

  const title = group ? (GROUP_TITLES[group.name.toLowerCase()] || group.name) : "Arkham City";
  $("map-label").textContent = hasPos
    ? (near ? "Near " + title + " · " + (items.length ? items.length + " markers" : "no marker data") : title + " · " + items.length + " markers")
    : "No player position yet";
  const msg = $("map-empty");
  if (mapLoadState === "error") {
    msg.textContent = mapError;
    msg.hidden = false;
  } else if (!items.length && !near && !bg) {
    msg.textContent = "No map markers for this area.";
    msg.hidden = false;
  } else {
    msg.hidden = true;
  }
  renderSelection();
}

// --- Map touch controls: drag to pan, pinch or wheel to zoom, tap to pick a marker ---
const mapPointers = new Map();
let mapDrag = null;
let mapPinch = null;

function canvasPoint(e) {
  const r = $("map-canvas").getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function zoomAt(px, py, nextZoom) {
  const wrap = $("map-wrap");
  const w = wrap.clientWidth, h = wrap.clientHeight;
  const z0 = mapT.zoom;
  const z1 = Math.max(MAP_ZOOM_MIN, Math.min(MAP_ZOOM_MAX, nextZoom));
  if (z1 === z0) return;
  mapT.x = px - w / 2 - (z1 / z0) * (px - w / 2 - mapT.x);
  mapT.y = py - h / 2 - (z1 / z0) * (py - h / 2 - mapT.y);
  mapT.zoom = z1;
  schedule();
}

function selectAt(mx, my) {
  if (!mapHits.length) return;
  let best = null, bestD = 22 * 22;
  for (const hit of mapHits) {
    const dx = hit.x - mx, dy = hit.y - my;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = hit.it; }
  }
  if (best) {
    selectedMarker = best;
    renderSelection();
    schedule();
  }
}

$("map-canvas").addEventListener("pointerdown", (e) => {
  const cv = e.currentTarget;
  if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const p = canvasPoint(e);
  mapPointers.set(e.pointerId, p);
  if (mapPointers.size === 1) {
    mapDrag = { sx: p.x, sy: p.y, lx: p.x, ly: p.y, moved: false };
    mapPinch = null;
  } else if (mapPointers.size === 2) {
    mapDrag = null;
    const pts = Array.from(mapPointers.values());
    mapPinch = {
      dist: Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)),
      mx: (pts[0].x + pts[1].x) / 2,
      my: (pts[0].y + pts[1].y) / 2,
      start: { x: mapT.x, y: mapT.y, zoom: mapT.zoom }
    };
  }
});

$("map-canvas").addEventListener("pointermove", (e) => {
  if (!mapPointers.has(e.pointerId)) return;
  const p = canvasPoint(e);
  mapPointers.set(e.pointerId, p);
  if (mapPointers.size === 1 && mapDrag) {
    const dx = p.x - mapDrag.lx, dy = p.y - mapDrag.ly;
    if (!mapDrag.moved && Math.hypot(p.x - mapDrag.sx, p.y - mapDrag.sy) > 8) mapDrag.moved = true;
    if (mapDrag.moved) {
      mapT.x += dx;
      mapT.y += dy;
      schedule();
    }
    mapDrag.lx = p.x;
    mapDrag.ly = p.y;
    e.preventDefault();
  } else if (mapPointers.size >= 2 && mapPinch) {
    const pts = Array.from(mapPointers.values());
    const dist = Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
    const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
    const wrap = $("map-wrap");
    const w = wrap.clientWidth, h = wrap.clientHeight;
    const z1 = Math.max(MAP_ZOOM_MIN, Math.min(MAP_ZOOM_MAX, mapPinch.start.zoom * dist / mapPinch.dist));
    const z0 = mapPinch.start.zoom;
    mapT.zoom = z1;
    mapT.x = mx - w / 2 - (z1 / z0) * (mapPinch.mx - w / 2 - mapPinch.start.x);
    mapT.y = my - h / 2 - (z1 / z0) * (mapPinch.my - h / 2 - mapPinch.start.y);
    schedule();
    e.preventDefault();
  }
});

function endMapPointer(e) {
  if (!mapPointers.has(e.pointerId)) return;
  const p = canvasPoint(e);
  const wasSingle = mapPointers.size === 1;
  const drag = mapDrag;
  mapPointers.delete(e.pointerId);
  if (mapPointers.size === 0) {
    mapPinch = null;
    mapDrag = null;
    if (wasSingle && drag && !drag.moved && e.type === "pointerup") selectAt(p.x, p.y);
  } else if (mapPointers.size === 1) {
    mapPinch = null;
    const q = Array.from(mapPointers.values())[0];
    mapDrag = { sx: q.x, sy: q.y, lx: q.x, ly: q.y, moved: true };
  }
}
$("map-canvas").addEventListener("pointerup", endMapPointer);
$("map-canvas").addEventListener("pointercancel", endMapPointer);

$("map-canvas").addEventListener("wheel", (e) => {
  e.preventDefault();
  const p = canvasPoint(e);
  zoomAt(p.x, p.y, mapT.zoom * (e.deltaY < 0 ? 1.18 : 1 / 1.18));
}, { passive: false });

$("map-sel-mark").addEventListener("click", () => {
  const it = selectedMarker;
  if (!it) return;
  send("mark\t" + Math.round(Number(it.x)) + "\t" + Math.round(Number(it.y)) + "\t" + Math.round(Number(it.z)) +
    "\t" + cleanField(it.type) + "\t" + cleanField(it.sub) + "\t" + cleanField(it.name || "Map marker"));
});

$("map-sel-clear").addEventListener("click", () => send("clear"));

$("map-sel-close").addEventListener("click", () => {
  selectedMarker = null;
  renderSelection();
  schedule();
});

function cleanField(text) {
  return String(text == null ? "" : text).replace(/[\t\r\n]+/g, " ").trim();
}

window.addEventListener("resize", () => schedule());
ensureMapIcons();
render();
checkSetup();

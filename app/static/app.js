import { store, auth } from "./store.js?v=5";

const state = {
  phase: "idle", // idle | armed | running | stopping
  sessionId: null,
  sessions: [],
  solves: [],
  rollups: [],
  startMs: 0,
  elapsedMs: 0,
  raf: null,
  holdTimer: null,
  holding: false,
  lastSolveId: null,
  activeSolveId: null,
  themeId: "light",
  settings: {},
  scrambleList: [],
  scrambleIndex: -1,
  pendingScramble: null,
  event: "333",
};

const el = {
  readout: document.getElementById("readout"),
  hint: document.getElementById("hint"),
  scramble: document.getElementById("scramble"),
  instrument: document.querySelector(".instrument"),
  sessionBtn: document.getElementById("session-btn"),
  sessionPop: document.getElementById("session-pop"),
  eventBtn: document.getElementById("event-btn"),
  eventPop: document.getElementById("event-pop"),
  newSession: document.getElementById("new-session"),
  cube: document.getElementById("cube"),
  solveList: document.getElementById("solve-list"),
  penaltyBar: document.getElementById("penalty-bar"),
  modal: document.getElementById("solve-modal"),
  modalTitle: document.getElementById("modal-title"),
  modalTime: document.getElementById("modal-time"),
  modalScramble: document.getElementById("modal-scramble"),
  modalPlusTwo: document.getElementById("modal-plus-two"),
  modalDnf: document.getElementById("modal-dnf"),
  modalDelete: document.getElementById("modal-delete"),
  modalMo3: document.getElementById("modal-mo3"),
  modalAo5: document.getElementById("modal-ao5"),
  modalAo12: document.getElementById("modal-ao12"),
  rollupPop: document.getElementById("rollup-pop"),
  rollupTitle: document.getElementById("rollup-title"),
  rollupList: document.getElementById("rollup-list"),
  metaSolved: document.getElementById("meta-solved"),
  metaRank: document.getElementById("meta-rank"),
  metaDeviation: document.getElementById("meta-deviation"),
  metaMoves: document.getElementById("meta-moves"),
  metaSession: document.getElementById("meta-session"),
  sparkline: document.getElementById("sparkline"),
  sparklinePath: document.getElementById("sparkline-path"),
  sparklineBest: document.getElementById("sparkline-best"),
  sparklineWorst: document.getElementById("sparkline-worst"),
  sparkEmpty: document.getElementById("spark-empty"),
  themesBtn: document.getElementById("themes-btn"),
  themesPop: document.getElementById("themes-pop"),
  themesList: document.getElementById("themes-list"),
  settingsBtn: document.getElementById("settings-btn"),
  settingsPop: document.getElementById("settings-pop"),
  scrambleSize: document.getElementById("scramble-size"),
  scrambleSizeValue: document.getElementById("scramble-size-value"),
  scrambleVisible: document.getElementById("scramble-visible"),
  cubeVisible: document.getElementById("cube-visible"),
  cubeSize: document.getElementById("cube-size"),
  cubeSizeValue: document.getElementById("cube-size-value"),
  font: document.getElementById("font"),
  sparkMode: document.getElementById("spark-mode"),
  bgUrl: document.getElementById("bg-url"),
  bgDim: document.getElementById("bg-dim"),
  bgDimValue: document.getElementById("bg-dim-value"),
  bgClear: document.getElementById("bg-clear"),
  confirmModal: document.getElementById("confirm-modal"),
  confirmTime: document.getElementById("confirm-time"),
  confirmText: document.getElementById("confirm-text"),
  confirmKeep: document.getElementById("confirm-keep"),
  confirmRedo: document.getElementById("confirm-redo"),
  signInBtn: document.getElementById("signin-btn"),
  signOutBtn: document.getElementById("signout-btn"),
  profileWrap: document.getElementById("profile-wrap"),
  profileBtn: document.getElementById("profile-btn"),
  profileAvatar: document.getElementById("profile-avatar"),
  profilePop: document.getElementById("profile-pop"),
  profilePopAvatar: document.getElementById("profile-pop-avatar"),
  profilePopName: document.getElementById("profile-pop-name"),
  profileEmail: document.getElementById("profile-email"),
  menuBtn: document.getElementById("menu-btn"),
  drawer: document.getElementById("drawer"),
  drawerClose: document.getElementById("drawer-close"),
  historyToggle: document.getElementById("history-toggle"),
  exportSession: document.getElementById("export-session"),
  exportAll: document.getElementById("export-all"),
  shortcutsBtn: document.getElementById("shortcuts-btn"),
  shortcutsModal: document.getElementById("shortcuts-modal"),
  shortcutHint: document.getElementById("shortcut-hint"),
  sessionManage: document.getElementById("session-manage"),
  sessionModal: document.getElementById("session-modal"),
  sessionName: document.getElementById("session-name"),
  sessionMeta: document.getElementById("session-meta"),
  sessionSave: document.getElementById("session-save"),
  sessionClear: document.getElementById("session-clear"),
  sessionDelete: document.getElementById("session-delete"),
  actionModal: document.getElementById("action-modal"),
  actionTitle: document.getElementById("action-title"),
  actionText: document.getElementById("action-text"),
  actionCancel: document.getElementById("action-cancel"),
  actionConfirm: document.getElementById("action-confirm"),
};

const statEl = {
  curTime: document.getElementById("stat-cur-time"),
  curMo3: document.getElementById("stat-cur-mo3"),
  curAo5: document.getElementById("stat-cur-ao5"),
  curAo12: document.getElementById("stat-cur-ao12"),
  bestTime: document.getElementById("stat-best-time"),
  bestMo3: document.getElementById("stat-best-mo3"),
  bestAo5: document.getElementById("stat-best-ao5"),
  bestAo12: document.getElementById("stat-best-ao12"),
};

const ARMED_MS = 300;

const IDLE_HINT = window.matchMedia("(pointer: coarse)").matches
  ? "hold to start"
  : 'hold to start · or press <kbd>space</kbd>';

const EVENTS = [
  { id: "222", name: "2x2", puzzle: "2x2x2", group: "2x2" },
  { id: "333", name: "3x3", puzzle: "3x3x3", group: "3x3" },
  { id: "333oh", name: "3x3 OH", puzzle: "3x3x3", group: "3x3" },
  { id: "333bf", name: "3x3 BLD", puzzle: "3x3x3", group: "3x3" },
  { id: "444", name: "4x4", puzzle: "4x4x4", scale: 1.3, group: "4x4" },
  { id: "444bf", name: "4x4 BLD", puzzle: "4x4x4", scale: 1.3, group: "4x4" },
  { id: "555", name: "5x5", puzzle: "5x5x5", scale: 1.5, group: "5x5" },
  { id: "555bf", name: "5x5 BLD", puzzle: "5x5x5", scale: 1.5, group: "5x5" },
  { id: "666", name: "6x6", puzzle: "6x6x6", scale: 1.7, group: "6x6+" },
  { id: "777", name: "7x7", puzzle: "7x7x7", scale: 1.9, group: "6x6+" },
  { id: "clock", name: "Clock", puzzle: "clock", scale: 1.1, group: "Other" },
  { id: "minx", name: "Megaminx", puzzle: "megaminx", scale: 1.7, group: "Other" },
  { id: "pyram", name: "Pyraminx", puzzle: "pyraminx", scale: 1.1, group: "Other" },
  { id: "skewb", name: "Skewb", puzzle: "skewb", scale: 1.1, group: "Other" },
  { id: "sq1", name: "Square-1", puzzle: "square1", scale: 1.2, group: "Other" },
  { id: "fto", name: "FTO", puzzle: "fto", scale: 1.2, group: "Other" },
  { id: "master_tetraminx", name: "Master Tetraminx", puzzle: "master_tetraminx", scale: 1.2, group: "Other" },
  { id: "kilominx", name: "Kilominx", puzzle: "kilominx", scale: 1.2, group: "Other" },
  { id: "redi_cube", name: "Redi Cube", puzzle: "redi_cube", scale: 1.2, group: "Other" },
  { id: "baby_fto", name: "Baby FTO", puzzle: "baby_fto", scale: 1.1, group: "Other" },
];

function applyEventScale() {
  const ev = EVENTS.find((e) => e.id === state.event);
  document.documentElement.style.setProperty("--scramble-event-scale", String(ev ? ev.scale || 1 : 1));
}

/* ---------- formatting ---------- */

function formatTime(ms, decimals = 3) {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return "—";
  if (ms < 0) ms = 0;
  const gran = 10 ** (3 - decimals);
  const rounded = Math.round(ms / gran) * gran;
  const totalSec = rounded / 1000;
  const m = Math.floor(totalSec / 60);
  const s = totalSec - m * 60;
  const msPart = String(rounded % 1000).padStart(3, "0").slice(0, decimals);
  if (m > 0) {
    return `${m}:${String(Math.floor(s)).padStart(2, "0")}.${msPart}`;
  }
  return `${s.toFixed(decimals)}`;
}

function formatSolveTime(solve) {
  if (solve.penalty === "DNF") return "DNF";
  const base = formatTime(solve.adjusted_ms);
  return solve.penalty === "PLUS_TWO" ? `${base}+` : base;
}

function penaltyClass(p) {
  return p === "PLUS_TWO" ? "plus-two" : p === "DNF" ? "dnf" : "";
}

function timeAgo(iso) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const secs = Math.floor((Date.now() - then) / 1000);
  if (secs < 5) return "just now";
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} day${days > 1 ? "s" : ""} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} mo ago`;
  return `${Math.floor(months / 12)} yr ago`;
}

function formatStamp(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function sessionName(id) {
  const s = state.sessions.find((x) => x.id === id);
  return s ? s.name : "";
}

function solveRank(solve) {
  const ranked = state.solves
    .filter((s) => s.penalty !== "DNF")
    .sort((a, b) => a.adjusted_ms - b.adjusted_ms);
  const pos = ranked.findIndex((s) => s.id === solve.id);
  if (pos === -1) return null;
  return { rank: pos + 1, of: ranked.length };
}

function sessionMean() {
  const vals = state.solves
    .filter((s) => s.penalty !== "DNF")
    .map((s) => s.adjusted_ms);
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

/* ---------- api ---------- */

/* ---------- scramble ---------- */

const FALLBACK_SPECS = {
  "222": { count: 11, moves: ["R", "L", "U", "D", "F", "B"] },
  "333": { count: 21, moves: ["R", "L", "U", "D", "F", "B"] },
  "333oh": { count: 21, moves: ["R", "L", "U", "D", "F", "B"] },
  "333bf": { count: 21, moves: ["R", "L", "U", "D", "F", "B"] },
  "444": { count: 44, moves: ["R", "Rw", "U", "Uw", "L", "Lw", "F", "Fw", "B", "Bw", "D", "Dw"] },
  "444bf": { count: 44, moves: ["R", "Rw", "U", "Uw", "L", "Lw", "F", "Fw", "B", "Bw", "D", "Dw"] },
  "555": { count: 60, moves: ["R", "Rw", "3Rw", "U", "Uw", "3Uw", "L", "Lw", "3Lw", "F", "Fw", "3Fw", "B", "Bw", "3Bw", "D", "Dw", "3Dw"] },
  "555bf": { count: 60, moves: ["R", "Rw", "3Rw", "U", "Uw", "3Uw", "L", "Lw", "3Lw", "F", "Fw", "3Fw", "B", "Bw", "3Bw", "D", "Dw", "3Dw"] },
  "666": { count: 80, moves: ["R", "Rw", "3Rw", "U", "Uw", "3Uw", "L", "Lw", "3Lw", "F", "Fw", "3Fw", "B", "Bw", "3Bw", "D", "Dw", "3Dw"] },
  "777": { count: 100, moves: ["R", "Rw", "3Rw", "U", "Uw", "3Uw", "L", "Lw", "3Lw", "F", "Fw", "3Fw", "B", "Bw", "3Bw", "D", "Dw", "3Dw"] },
  clock: { count: 18, clock: true },
  minx: { count: 70, minx: true },
  kilominx: { count: 32, minx: true },
  pyram: { count: 12, moves: ["R", "L", "U", "B"], tips: true },
  master_tetraminx: { count: 26, moves: ["R", "L", "U", "B"], tips: true },
  skewb: { count: 11, moves: ["R", "L", "U", "B"] },
  sq1: { count: 32, sq1: true },
  fto: { count: 28, moves: ["R", "L", "U", "B", "BR", "BL", "F", "D"] },
  redi_cube: { count: 24, moves: ["R", "L", "U", "D", "F", "B"] },
  baby_fto: { count: 20, moves: ["R", "L", "U", "B", "BR", "BL", "F", "D"] },
};
const SCRAMBLE_SUFFIXES = ["", "'", "2"];

function _randChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function _clockScramble(count) {
  const pins = ["UR", "DR", "DL", "UL", "U", "R", "D", "L", "ALL"];
  const vals = ["-5", "-4", "-3", "-2", "-1", "0", "1", "2", "3", "4", "5", "6"];
  const out = [];
  let prev = "";
  while (out.length < count) {
    const m = _randChoice(pins);
    if (m === prev) continue;
    out.push(m + _randChoice(vals));
    prev = m;
    if (out.length < count && Math.random() < 0.2) {
      out.push("y2");
      prev = "y2";
    }
  }
  return out.join(" ");
}

function _minxScramble(count) {
  const moves = ["R++", "R--", "D++", "D--", "U", "U'"];
  const out = [];
  let prev = "";
  while (out.length < count) {
    const m = _randChoice(moves);
    const base = m.replace(/[+'-]/g, "");
    if (base === prev) continue;
    out.push(m);
    prev = base;
  }
  return out.join(" ");
}

function _sq1Scramble(count) {
  const vals = ["-5", "-4", "-3", "-2", "-1", "0", "1", "2", "3", "4", "5"];
  const pairs = [];
  for (let i = 0; i < Math.ceil(count / 2); i++) {
    pairs.push(`(${_randChoice(vals)},${_randChoice(vals)})`);
  }
  return pairs.join(" / ");
}

function generateFallbackScramble(eventId = state.event) {
  const spec = FALLBACK_SPECS[eventId] || FALLBACK_SPECS["333"];
  if (spec.clock) return _clockScramble(spec.count);
  if (spec.minx) return _minxScramble(spec.count);
  if (spec.sq1) return _sq1Scramble(spec.count);
  const moves = [];
  let prev = "";
  while (moves.length < spec.count) {
    const move = _randChoice(spec.moves);
    const base = move.replace(/^[0-9]+/, "").replace(/w$/, "");
    if (base === prev) continue;
    moves.push(move + _randChoice(SCRAMBLE_SUFFIXES));
    prev = base;
  }
  if (spec.tips) {
    const tips = ["l", "r", "u", "b"];
    const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      moves.push(_randChoice(tips) + _randChoice(["", "'"]));
    }
  }
  return moves.join(" ");
}

function setCubeAlg(moves) {
  try {
    el.cube.alg = moves;
  } catch (err) {
    /* cube is optional; ignore */
  }
}

function fitScramble() {
  const s = el.scramble;
  s.style.fontSize = "";
  s.style.maxHeight = "";
  const max = parseFloat(getComputedStyle(s).fontSize);
  const min = 9;
  const ev = EVENTS.find((e) => e.id === state.event);
  const narrowPortrait = window.matchMedia("(max-width: 700px) and (orientation: portrait)").matches;
  const maxLines = ev && (ev.scale || 1) >= 1.7 ? 5 : narrowPortrait ? 4 : 3;
  const cap = (sz) => {
    s.style.maxHeight = `${maxLines * sz * 1.55}px`;
  };
  const fits = (size) => {
    s.style.fontSize = `${size}px`;
    cap(size);
    return s.scrollHeight <= s.clientHeight + 1;
  };
  if (!fits(max)) {
    let low = min;
    let high = max;
    while (high - low > 0.5) {
      const mid = Math.round(((low + high) / 2) * 2) / 2;
      if (fits(mid)) low = mid;
      else high = mid;
    }
    fits(low);
  } else {
    s.style.fontSize = "";
    cap(max);
  }
  s.title = s.textContent;
}

/* ---------- cube colors ---------- */

const DEFAULT_CUBE_COLORS = {
  U: "#ffffff",
  D: "#ffd500",
  F: "#009b48",
  B: "#0046ad",
  R: "#b71234",
  L: "#ff5800",
};

let cubeColors = { ...DEFAULT_CUBE_COLORS };

function applyCubeColors() {
  try {
    el.cube.stickers = { ...cubeColors };
  } catch (err) {
    /* cube not upgraded yet; retried on next scramble */
  }
}

/* ---------- settings ---------- */

const SETTINGS_KEY = "x3.settings";
const SESSION_KEY = "x3.session";

const FONT_OPTIONS = [
  "Space Grotesk", "Space Mono", "Inter", "JetBrains Mono", "Manrope",
  "IBM Plex Sans", "IBM Plex Mono", "Fira Code", "Sora", "Outfit",
  "Roboto Mono", "DM Mono", "Inconsolata", "Public Sans",
];

function loadFont(name) {
  if (!name) return;
  const id = `gf-${name.replace(/\s+/g, "-").toLowerCase()}`;
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, "+")}:wght@400;500;600;700&display=swap`;
  document.head.appendChild(link);
}

function applySettings() {
  document.documentElement.style.setProperty("--scramble-size", `${state.settings.scrambleSize / 100}`);
  el.scrambleSizeValue.textContent = `${state.settings.scrambleSize}%`;
  el.scrambleVisible.checked = !!state.settings.showScramble;
  document.body.classList.toggle("scramble-hidden", !state.settings.showScramble);
  el.cubeVisible.checked = state.settings.cubeVisible;
  document.body.classList.toggle("cube-hidden", !state.settings.cubeVisible);
  document.documentElement.style.setProperty("--cube-size", `${state.settings.cubeSize}px`);
  el.cubeSizeValue.textContent = String(state.settings.cubeSize);
  document.documentElement.style.setProperty("--font-display", `"${state.settings.fontDisplay}"`);
  document.documentElement.style.setProperty("--font-mono", `"${state.settings.fontMono}"`);
  loadFont(state.settings.fontDisplay);
  loadFont(state.settings.fontMono);
  fitScramble();
}

function fillFontSelect(sel, names, current) {
  sel.innerHTML = "";
  for (const n of names) {
    const o = document.createElement("option");
    o.value = n;
    o.textContent = n;
    sel.appendChild(o);
  }
  sel.value = names.includes(current) ? current : names[0];
}

function initSettings() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
  } catch (err) {
    /* ignore */
  }
  state.settings = {
    scrambleSize: 100,
    showScramble: true,
    cubeVisible: true,
    cubeSize: 118,
    fontDisplay: "Space Grotesk",
    fontMono: "Space Mono",
    sparkMode: "line",
    ...(saved || {}),
  };
  if (saved && saved.sparkMode !== "swarm" && saved.sparkMode !== "line") {
    state.settings.sparkMode = "line";
  }
  if (saved && saved.font) {
    state.settings.fontDisplay = saved.font;
    state.settings.fontMono = saved.font;
  }
  fillFontSelect(el.font, FONT_OPTIONS, state.settings.fontDisplay);
  el.scrambleSize.value = state.settings.scrambleSize;
  el.cubeSize.value = state.settings.cubeSize;
  applySettings();
  el.scrambleSize.addEventListener("input", () => {
    state.settings.scrambleSize = Number(el.scrambleSize.value);
    saveSettings();
    applySettings();
  });
  el.cubeSize.addEventListener("input", () => {
    state.settings.cubeSize = Number(el.cubeSize.value);
    saveSettings();
    applySettings();
  });
  el.scrambleVisible.addEventListener("change", () => {
    state.settings.showScramble = el.scrambleVisible.checked;
    saveSettings();
    applySettings();
  });
  el.cubeVisible.addEventListener("change", () => {
    state.settings.cubeVisible = el.cubeVisible.checked;
    saveSettings();
    applySettings();
  });
  el.font.addEventListener("change", () => {
    const f = el.font.value;
    state.settings.font = f;
    state.settings.fontDisplay = f;
    state.settings.fontMono = f;
    saveSettings();
    applySettings();
  });
  el.sparkMode.value = state.settings.sparkMode;
  el.sparkMode.addEventListener("change", () => {
    state.settings.sparkMode = el.sparkMode.value === "swarm" ? "swarm" : "line";
    saveSettings();
    renderSparkline();
  });
  initBackground();
}

const BG_URL_KEY = "x3.bgUrl";
const BG_DIM_KEY = "x3.bgDim";

function validBgUrl(v) {
  const u = (v || "").trim();
  return /^https?:\/\/\S+\.\S+/.test(u) ? u : "";
}

function applyBackground(url, dim) {
  const root = document.documentElement;
  const clean = validBgUrl(url);
  root.setAttribute("data-bg-url", clean);
  root.setAttribute("data-bg-dim", String(Math.min(95, Math.max(0, dim))));
  if (clean) {
    root.style.setProperty("--bg-image", `url("${clean.replace(/"/g, "")}")`);
    root.style.setProperty("--bg-veil", String(Math.min(0.95, Math.max(0, dim)) / 100));
    document.body.classList.add("has-bg");
  } else {
    root.style.removeProperty("--bg-image");
    root.style.removeProperty("--bg-veil");
    document.body.classList.remove("has-bg");
  }
  if (el.bgUrl && document.activeElement !== el.bgUrl) el.bgUrl.value = clean;
  if (el.bgDimValue) el.bgDimValue.textContent = `${dim}%`;
}

function restoreBackgroundVars(root) {
  const veiled = document.body.classList.contains("has-bg");
  const url = veiled ? root.getAttribute("data-bg-url") : "";
  const dim = veiled ? root.getAttribute("data-bg-dim") || "80" : "80";
  if (url) {
    root.style.setProperty("--bg-image", `url("${url}")`);
    root.style.setProperty("--bg-veil", String(Math.min(0.95, Math.max(0, Number(dim))) / 100));
    document.body.classList.add("has-bg");
  } else {
    root.style.removeProperty("--bg-image");
    root.style.removeProperty("--bg-veil");
    document.body.classList.remove("has-bg");
  }
}

function initBackground() {
  let dim = 80;
  try {
    const d = Number(localStorage.getItem(BG_DIM_KEY));
    if (Number.isFinite(d)) dim = Math.min(95, Math.max(0, d));
  } catch (err) {
    /* ignore */
  }
  const params = new URLSearchParams(location.search);
  const query = validBgUrl(params.get("bg"));
  const qDim = Number(params.get("bgdim"));
  if (Number.isFinite(qDim)) dim = Math.min(95, Math.max(0, qDim));
  let saved = "";
  try {
    saved = validBgUrl(localStorage.getItem(BG_URL_KEY));
  } catch (err) {
    /* ignore */
  }
  const url = query || saved;
  if (el.bgDim) el.bgDim.value = dim;
  applyBackground(url, dim);
  if (el.bgUrl) {
    el.bgUrl.addEventListener("change", () => {
      const clean = validBgUrl(el.bgUrl.value);
      try {
        if (clean) localStorage.setItem(BG_URL_KEY, clean);
        else localStorage.removeItem(BG_URL_KEY);
      } catch (err) {
        /* ignore */
      }
      applyBackground(clean, Number(el.bgDim.value));
    });
  }
  if (el.bgDim) {
    el.bgDim.addEventListener("input", () => {
      const d = Number(el.bgDim.value);
      try {
        localStorage.setItem(BG_DIM_KEY, String(d));
      } catch (err) {
        /* ignore */
      }
      applyBackground(validBgUrl(el.bgUrl.value), d);
    });
  }
  if (el.bgClear) {
    el.bgClear.addEventListener("click", () => {
      try {
        localStorage.removeItem(BG_URL_KEY);
      } catch (err) {
        /* ignore */
      }
      applyBackground("", Number(el.bgDim.value));
    });
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  } catch (err) {
    /* ignore */
  }
}

/* ---------- data export ---------- */

function exportSessionRow(session) {
  return {
    id: session.id,
    name: session.name,
    event: session.event,
    created_at: session.created_at || "",
  };
}

function exportSolveRow(solve) {
  return {
    id: solve.id,
    session_id: solve.session_id,
    scramble: solve.scramble,
    time_ms: solve.time_ms,
    adjusted_ms: solve.adjusted_ms,
    penalty: solve.penalty,
    solved_at: solve.solved_at,
  };
}

function exportData(sessions, solves) {
  return {
    format: "x3-solves",
    version: 1,
    exported_at: new Date().toISOString(),
    sessions: sessions.map(exportSessionRow),
    solves: solves.map(exportSolveRow),
  };
}

function safeFilePart(value) {
  return String(value || "session")
    .trim()
    .replace(/[^a-z0-9_-]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "session";
}

function downloadJson(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function exportStatus(text) {
  el.hint.textContent = text;
  setTimeout(() => {
    if (state.phase === "idle") setHint(IDLE_HINT);
  }, 1800);
}

function exportCurrentSession() {
  const session = state.sessions.find((s) => s.id === state.sessionId);
  if (!session) return;
  downloadJson(
    exportData([session], state.solves),
    `x3-${safeFilePart(session.name)}-${new Date().toISOString().slice(0, 10)}.json`
  );
  exportStatus("session exported");
}

async function exportAllSessions() {
  if (el.exportAll) el.exportAll.disabled = true;
  try {
    const sessions = await store.listSessions();
    const solves = [];
    for (const session of sessions) {
      solves.push(...(await store.listSolves(session.id)));
    }
    downloadJson(
      exportData(sessions, solves),
      `x3-all-sessions-${new Date().toISOString().slice(0, 10)}.json`
    );
    exportStatus("all sessions exported");
  } catch (err) {
    exportStatus(`export failed: ${err.message}`);
  } finally {
    if (el.exportAll) el.exportAll.disabled = false;
  }
}

/* ---------- themes ---------- */

const THEME_KEY = "x3.theme";
let lastThemeVars = [];
const SYSTEM_THEMES = [
  {
    id: "light",
    name: "Paper White",
    group: "x3",
    dark: false,
    fontDisplay: '"Charter", "Bitstream Charter", "Sitka Text", Georgia, "Times New Roman", serif',
  },
  { id: "dark", name: "x3 · Dark", group: "x3", dark: true },
];

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function applyTheme(id) {
  const root = document.documentElement;
  const theme =
    SYSTEM_THEMES.find((t) => t.id === id) || (window.THEMES || []).find((t) => t.id === id);
  if (!theme) {
    if (id !== "dark") applyTheme("dark");
    return;
  }
  state.themeId = id;
  root.dataset.themeId = id;
  const fontUrl = theme.fontUrl || null;
  let fontLink = document.getElementById("theme-font");
  if (fontUrl) {
    if (!fontLink) {
      fontLink = document.createElement("link");
      fontLink.id = "theme-font";
      fontLink.rel = "stylesheet";
      document.head.appendChild(fontLink);
    }
    if (fontLink.getAttribute("href") !== fontUrl) fontLink.setAttribute("href", fontUrl);
  } else if (fontLink) {
    fontLink.remove();
  }
  state.themeId = id;
  try {
    localStorage.setItem(THEME_KEY, id);
  } catch (err) {
    /* ignore */
  }
  if (theme.colors) {
    const c = theme.colors;
    const ink = hexToRgb(c.ink);
    root.style.setProperty("--face", c.face);
    root.style.setProperty("--face-deep", c.faceDeep);
    root.style.setProperty("--ink", c.ink);
    root.style.setProperty("--ink-soft", c.inkSoft);
    root.style.setProperty("--accent", c.accent);
    root.style.setProperty("--ok", c.ok);
    root.style.setProperty("--bad", c.bad);
    root.style.setProperty("--brass", c.brass);
    root.style.setProperty("--hair", `rgba(${ink.r},${ink.g},${ink.b},0.14)`);
    root.style.setProperty("--hair-strong", `rgba(${ink.r},${ink.g},${ink.b},0.3)`);
    root.style.setProperty(
      "--shadow",
      theme.dark ? "0 6px 18px rgba(0,0,0,0.55)" : "0 6px 18px rgba(16,18,26,0.12)"
    );
    const tc = cubeColorsFromTheme(theme);
    if (tc) {
      cubeColors = tc;
      applyCubeColors();
    }
  } else {
    root.removeAttribute("style");
    root.dataset.theme = theme.dark ? "dark" : "light";
    cubeColors = { ...DEFAULT_CUBE_COLORS };
    applyCubeColors();
  }
  restoreBackgroundVars(root);
  if (theme.fontDisplay) {
    root.style.setProperty("--font-display", theme.fontDisplay);
  } else {
    root.style.removeProperty("--font-display");
  }
  if (theme.fontMono) {
    root.style.setProperty("--font-mono", theme.fontMono);
  } else {
    root.style.removeProperty("--font-mono");
  }
  for (const k of lastThemeVars) root.style.removeProperty(k);
  lastThemeVars = [];
  if (theme.vars) {
    for (const [k, v] of Object.entries(theme.vars)) {
      root.style.setProperty(k, v);
      lastThemeVars.push(k);
    }
  }
  if (window.refreshFavicon) window.refreshFavicon();
}

function cubeColorsFromTheme(theme) {
  if (!theme.colors) return null;
  const c = theme.colors;
  return { U: c.face, D: c.brass, F: c.ok, B: c.accent, R: c.bad, L: c.ink };
}

function initTheme() {
  const params = new URLSearchParams(location.search);
  const query = params.get("theme");
  if (query) {
    applyTheme(query);
    return;
  }
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) {
    applyTheme(saved);
    return;
  }
  applyTheme("star-wars");
}

function renderThemesList(listEl) {
  listEl.innerHTML = "";
  const all = [...SYSTEM_THEMES, ...(window.THEMES || [])];
  const grouped = {};
  for (const t of all) {
    const g = t.group || "x3";
    (grouped[g] = grouped[g] || []).push(t);
  }
  for (const g of Object.keys(grouped)) {
    const head = document.createElement("div");
    head.className = "themes-group";
    head.textContent = g;
    listEl.appendChild(head);
    for (const t of grouped[g]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-item" + (state.themeId === t.id ? " active" : "");
      const face = t.colors ? t.colors.face : "#e7e9ec";
      const accent = t.colors ? t.colors.accent : "#1e6fd9";
      const ink = t.colors ? t.colors.ink : "#10121a";
      const name = document.createElement("span");
      name.className = "theme-name";
      name.textContent = t.name;
      const sw = document.createElement("span");
      sw.className = "theme-swatches";
      for (const col of [face, accent, ink]) {
        const i = document.createElement("i");
        i.style.background = col;
        sw.appendChild(i);
      }
      btn.append(name, sw);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        applyTheme(t.id);
        refreshThemeLists();
      });
      listEl.appendChild(btn);
    }
  }
}

function refreshThemeLists() {
  renderThemesList(el.themesList);
}

function applyScramble(moves) {
  el.scramble.textContent = moves;
  el.scramble.classList.remove("scramble-empty");
  setCubeAlg(moves);
  applyCubeColors();
  fitScramble();
}

async function generateScramble(eventId = state.event) {
  const fallback = generateFallbackScramble(eventId);
  try {
    const mod = await import("https://cdn.cubing.net/v0/js/cubing/scramble");
    const scramble = await mod.randomScrambleForEvent(eventId);
    return scramble.toString();
  } catch (err) {
    return fallback;
  }
}

let scramblePrefetch = 0;

async function prefetchScramble() {
  const gen = ++scramblePrefetch;
  const eventId = state.event;
  const moves = await generateScramble(eventId);
  if (gen === scramblePrefetch && eventId === state.event && moves) {
    state.pendingScramble = moves;
  }
}

function applyNextScramble(moves) {
  state.scrambleList = state.scrambleList.slice(0, state.scrambleIndex + 1);
  state.scrambleList.push(moves);
  state.scrambleIndex = state.scrambleList.length - 1;
  applyScramble(moves);
  prefetchScramble();
}

function nextScramble() {
  const displayRequest = ++displayScrambleRequest;
  el.penaltyBar.hidden = true;
  const ready = state.pendingScramble;
  state.pendingScramble = null;
  if (ready) {
    applyNextScramble(ready);
    return;
  }
  const fallback = generateFallbackScramble();
  applyNextScramble(fallback);
  const displayedIndex = state.scrambleIndex;
  const eventId = state.event;
  generateScramble(eventId).then((moves) => {
    if (
      moves && moves !== fallback &&
      displayRequest === displayScrambleRequest &&
      eventId === state.event &&
      state.scrambleIndex === displayedIndex &&
      state.scrambleList[displayedIndex] === fallback
    ) {
      state.scrambleList[displayedIndex] = moves;
      applyScramble(moves);
    }
  });
}

let displayScrambleRequest = 0;

function prevScramble() {
  if (state.scrambleIndex > 0) {
    el.penaltyBar.hidden = true;
    state.scrambleIndex--;
    applyScramble(state.scrambleList[state.scrambleIndex]);
  }
}

/* ---------- sessions ---------- */

function newestSession(sessions) {
  return sessions.reduce(
    (a, s) => (!a || (s.created_at || "").localeCompare(a.created_at) > 0 ? s : a),
    null
  );
}

function mostRecentlyActive(sessions, activity) {
  let best = null;
  let bestTs = "";
  for (const s of sessions) {
    const ts = activity[s.id] || "";
    if (ts && (bestTs === "" || ts > bestTs)) {
      best = s;
      bestTs = ts;
    }
  }
  return best;
}

async function loadSessionsForEvent() {
  const eventId = state.event;
  const all = await store.listSessions();
  if (eventId !== state.event) return;
  state.sessions = all.filter((s) => s.event === eventId);
  if (state.sessions.length === 0) {
    const created = await store.createSession({ name: "Session 1", event: state.event });
    state.sessions = [created];
  }
  renderSessionList();
  let saved = null;
  try {
    saved = localStorage.getItem(SESSION_KEY);
  } catch (err) {
    /* ignore */
  }
  const target =
    state.sessions.find((s) => s.id === saved) ||
    mostRecentlyActive(state.sessions, store.solveActivity()) ||
    newestSession(state.sessions) ||
    state.sessions[0];
  await loadSession(target.id);
}

async function resumeActiveSession() {
  const all = await store.listSessions();
  const active = mostRecentlyActive(all, store.solveActivity());
  if (!active) return;
  if (active.event !== state.event) {
    state.event = active.event;
    try {
      localStorage.setItem("x3.event", active.event);
    } catch (err) {
      /* ignore */
    }
  }
  try {
    localStorage.setItem(SESSION_KEY, active.id);
  } catch (err) {
    /* ignore */
  }
}

function renderSessionList() {
  el.sessionPop.innerHTML = "";
  const newest = newestSession(state.sessions);
  for (const s of state.sessions) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "session-item" + (s.id === state.sessionId ? " active" : "");
    btn.dataset.id = s.id;
    const name = document.createElement("span");
    name.textContent = s.name;
    const count = document.createElement("span");
    count.className = "session-count";
    count.textContent = String(s.solve_count);
    btn.append(name, count);
    if (newest && s.id === newest.id) {
      const tag = document.createElement("span");
      tag.className = "session-tag";
      tag.textContent = "recent";
      btn.appendChild(tag);
    }
    btn.addEventListener("click", () => {
      if (state.phase !== "idle") return;
      el.sessionPop.hidden = true;
      loadSession(s.id);
    });
    el.sessionPop.appendChild(btn);
  }
  const current = state.sessions.find((s) => s.id === state.sessionId);
  el.sessionBtn.textContent = current ? current.name : "session";
}

function renderEventList() {
  el.eventPop.innerHTML = "";
  let lastGroup = null;
  for (const ev of EVENTS) {
    if (ev.group !== lastGroup) {
      const head = document.createElement("div");
      head.className = "events-group";
      head.textContent = ev.group;
      el.eventPop.appendChild(head);
      lastGroup = ev.group;
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "session-item" + (ev.id === state.event ? " active" : "");
    btn.textContent = ev.name;
    btn.addEventListener("click", () => {
      el.eventPop.hidden = true;
      switchEvent(ev.id);
    });
    el.eventPop.appendChild(btn);
  }
  const cur = EVENTS.find((e) => e.id === state.event);
  el.eventBtn.textContent = cur ? cur.name : "3x3";
}

async function switchEvent(id) {
  if (id === state.event || state.phase !== "idle") return;
  state.event = id;
  try {
    localStorage.setItem("x3.event", id);
  } catch (err) {
    /* ignore */
  }
  state.scrambleList = [];
  state.scrambleIndex = -1;
  state.pendingScramble = null;
  scramblePrefetch++; // discard any in-flight prefetch from the old event
  const ev = EVENTS.find((e) => e.id === id);
  if (ev) {
    try {
      el.cube.puzzle = ev.puzzle;
      el.cube.setAttribute("puzzle", ev.puzzle);
    } catch (err) {
      /* ignore */
    }
  }
  applyEventScale();
  renderEventList();
  await loadSessionsForEvent();
  await nextScramble();
}

async function loadSession(id) {
  const requestId = ++sessionLoadRequest;
  state.sessionId = id;
  try {
    localStorage.setItem(SESSION_KEY, String(id));
  } catch (err) {
    /* ignore */
  }
  const solves = await store.listSolves(id);
  if (requestId !== sessionLoadRequest || state.sessionId !== id) return;
  state.solves = solves;
  const active = state.sessions.find((s) => s.id === id);
  if (active) active.solve_count = state.solves.length;
  state.rollups = buildRollups(state.solves);
  const session = computeSession();
  renderStats(session);
  renderSolves();
  renderSparkline();
  renderSessionList();
}

let sessionLoadRequest = 0;
let serverRefreshPending = false;
let serverRefreshInFlight = false;

function sameSessions(left, right) {
  return left.length === right.length && left.every((session, index) => {
    const other = right[index];
    return session.id === other.id && session.name === other.name &&
      session.event === other.event && session.created_at === other.created_at &&
      session.solve_count === other.solve_count;
  });
}

function sameSolves(left, right) {
  return left.length === right.length && left.every((solve, index) => {
    const other = right[index];
    return solve.id === other.id && solve.session_id === other.session_id &&
      solve.scramble === other.scramble && solve.time_ms === other.time_ms &&
      solve.adjusted_ms === other.adjusted_ms && solve.penalty === other.penalty &&
      solve.solved_at === other.solved_at;
  });
}

async function refreshServerState() {
  const eventId = state.event;
  const allSessions = await store.listSessions();
  if (state.phase !== "idle" || state.event !== eventId) {
    serverRefreshPending = true;
    return;
  }
  const sessions = allSessions.filter((session) => session.event === eventId);
  if (!sessions.length) {
    state.sessions = sessions;
    await loadSessionsForEvent();
    return;
  }

  let targetId = state.sessionId;
  if (!sessions.some((session) => session.id === targetId)) {
    let saved = null;
    try { saved = localStorage.getItem(SESSION_KEY); } catch (err) { /* ignore */ }
    targetId = sessions.find((session) => session.id === saved)?.id ||
      mostRecentlyActive(sessions, store.solveActivity())?.id ||
      newestSession(sessions)?.id || sessions[0].id;
  }
  const solves = await store.listSolves(targetId);
  if (state.phase !== "idle" || state.event !== eventId) {
    serverRefreshPending = true;
    return;
  }
  const active = sessions.find((session) => session.id === targetId);
  if (active) active.solve_count = solves.length;
  const sessionsChanged = !sameSessions(state.sessions, sessions);
  const sessionChanged = targetId !== state.sessionId;
  const solvesChanged = sessionChanged || !sameSolves(state.solves, solves);
  state.sessions = sessions;
  if (solvesChanged) {
    state.sessionId = targetId;
    state.solves = solves;
    state.rollups = buildRollups(solves);
    try { localStorage.setItem(SESSION_KEY, String(targetId)); } catch (err) { /* ignore */ }
    renderStats(computeSession());
    renderSolves();
    renderSparkline();
  }
  if (sessionsChanged || solvesChanged) renderSessionList();
}

function refreshServerStateWhenIdle() {
  if (!auth.isSignedIn()) return;
  if (state.phase !== "idle" || serverRefreshInFlight) {
    serverRefreshPending = true;
    return;
  }
  serverRefreshPending = false;
  serverRefreshInFlight = true;
  refreshServerState().catch(() => {
    /* keep the cached state if the background refresh fails */
  }).finally(() => {
    serverRefreshInFlight = false;
    if (serverRefreshPending && state.phase === "idle") refreshServerStateWhenIdle();
  });
}

async function createSession() {
  if (state.phase !== "idle") return;
  const n = state.sessions.length + 1;
  const created = await store.createSession({ name: `Session ${n}`, event: state.event });
  await loadSessionsForEvent();
  await loadSession(created.id);
}

/* ---------- rendering ---------- */

/* ---------- rolling averages (csTimer-style) ---------- */

function rolling(solves, n, trim, end = solves.length) {
  if (end < n) return null;
  const start = end - n;
  let dnf = 0;
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  for (let i = start; i < end; i++) {
    const solve = solves[i];
    if (solve.penalty === "DNF") dnf++;
    else {
      const value = solve.adjusted_ms;
      sum += value;
      if (value < min) min = value;
      if (value > max) max = value;
    }
  }
  const dnfLimit = trim ? 2 : 1;
  if (dnf >= dnfLimit) return "DNF";
  if (!trim) return sum / (n - dnf);
  return dnf === 1 ? (sum - min) / (n - 2) : (sum - min - max) / (n - 2);
}

function buildRollups(solves) {
  return solves.map((_, index) => {
    const end = index + 1;
    return {
      mo3: rolling(solves, 3, false, end),
      ao5: rolling(solves, 5, true, end),
      ao12: rolling(solves, 12, true, end),
      ao100: rolling(solves, 100, true, end),
    };
  });
}

function recomputeRollupsFrom(fromIndex, limit = 100) {
  const end = Math.min(state.solves.length, fromIndex + limit);
  for (let index = fromIndex; index < end; index++) {
    const endIndex = index + 1;
    state.rollups[index] = {
      mo3: rolling(state.solves, 3, false, endIndex),
      ao5: rolling(state.solves, 5, true, endIndex),
      ao12: rolling(state.solves, 12, true, endIndex),
      ao100: rolling(state.solves, 100, true, endIndex),
    };
  }
  state.rollups.length = state.solves.length;
}

function appendSolveToSession(solve) {
  state.solves.push(solve);
  const end = state.solves.length;
  state.rollups.push({
    mo3: rolling(state.solves, 3, false, end),
    ao5: rolling(state.solves, 5, true, end),
    ao12: rolling(state.solves, 12, true, end),
    ao100: rolling(state.solves, 100, true, end),
  });
  const active = state.sessions.find((session) => session.id === state.sessionId);
  if (active) active.solve_count = end;
}

function computeSession() {
  const solves = state.solves;
  const rollups = state.rollups;
  const valid = solves.filter((s) => s.penalty !== "DNF");
  const vals = valid.map((s) => s.adjusted_ms);
  const solveBounds = minMax(vals);
  const bestOf = (k) => {
    let best = null;
    for (const r of rollups) {
      const v = r[k];
      if (v === null || v === "DNF") continue;
      if (best === null || v < best) best = v;
    }
    return best;
  };
  const last = rollups[rollups.length - 1] || {};
  return {
    count: solves.length,
    mean: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
    bestTime: vals.length ? solveBounds.min : null,
    current: {
      time: solves.length ? solves[solves.length - 1] : null,
      mo3: last.mo3 ?? null,
      ao5: last.ao5 ?? null,
      ao12: last.ao12 ?? null,
      ao100: last.ao100 ?? null,
    },
    best: {
      time: vals.length ? solveBounds.min : null,
      mo3: bestOf("mo3"),
      ao5: bestOf("ao5"),
      ao12: bestOf("ao12"),
      ao100: bestOf("ao100"),
    },
    rollups,
  };
}

function fmtAvg(v) {
  if (v === null || v === undefined) return "—";
  if (v === "DNF") return "DNF";
  return formatTime(Math.round(v));
}

function minMax(values) {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return { min, max };
}

function fmtTimeMs(ms) {
  return ms === null || ms === undefined ? "—" : formatTime(Math.round(ms));
}

function renderStats(session) {
  const set = (id, el, text, dnf) => {
    el.textContent = text;
    el.classList.toggle("dnf", dnf);
  };
  const curTime = session.current.time;
  set(statEl.curTime, statEl.curTime, curTime ? formatSolveTime(curTime) : "—", curTime && curTime.penalty === "DNF");
  set(statEl.curMo3, statEl.curMo3, fmtAvg(session.current.mo3), session.current.mo3 === "DNF");
  set(statEl.curAo5, statEl.curAo5, fmtAvg(session.current.ao5), session.current.ao5 === "DNF");
  set(statEl.curAo12, statEl.curAo12, fmtAvg(session.current.ao12), session.current.ao12 === "DNF");
  set(statEl.bestTime, statEl.bestTime, fmtTimeMs(session.bestTime), false);
  set(statEl.bestMo3, statEl.bestMo3, fmtAvg(session.best.mo3), session.best.mo3 === "DNF");
  set(statEl.bestAo5, statEl.bestAo5, fmtAvg(session.best.ao5), session.best.ao5 === "DNF");
  set(statEl.bestAo12, statEl.bestAo12, fmtAvg(session.best.ao12), session.best.ao12 === "DNF");
}

function historySummary() {
  let bestMs = Infinity;
  let secondBestMs = Infinity;
  let validCount = 0;
  for (const solve of state.solves) {
    if (solve.penalty === "DNF") continue;
    validCount++;
    if (solve.adjusted_ms < bestMs) {
      secondBestMs = bestMs;
      bestMs = solve.adjusted_ms;
    } else if (solve.adjusted_ms < secondBestMs) {
      secondBestMs = solve.adjusted_ms;
    }
  }
  const bestFor = (key) => {
    let best = Infinity;
    for (const row of state.rollups) {
      const value = row[key];
      if (value !== null && value !== "DNF" && value < best) best = value;
    }
    return best;
  };
  return { bestMs, secondBestMs, validCount, bestAo5: bestFor("ao5"), bestAo12: bestFor("ao12") };
}

function makeSolveRow(solve, chronIdx, summary) {
  const li = document.createElement("li");
  li.className = "solve-row";
  li.tabIndex = 0;
  li.title = "view solve";
  li.dataset.solveId = solve.id;
  if (solve.penalty !== "DNF" && solve.adjusted_ms === summary.bestMs) {
    li.classList.add("solve-best");
  }
  const idx = document.createElement("span");
  idx.className = "solve-index";
  idx.textContent = String(chronIdx + 1);

  const time = document.createElement("span");
  time.className = `solve-time ${penaltyClass(solve.penalty)}`;
  const timeText = document.createElement("span");
  timeText.textContent = formatSolveTime(solve);
  time.appendChild(timeText);
  const otherBest = solve.adjusted_ms === summary.bestMs ? summary.secondBestMs : summary.bestMs;
  if (summary.validCount > 1 && solve.penalty !== "DNF" && solve.adjusted_ms < otherBest) {
    const fast = document.createElement("span");
    fast.className = "solve-fast";
    fast.textContent = "⚡";
    fast.title = "suspiciously fast";
    time.appendChild(fast);
  }

  const rollup = state.rollups[chronIdx] || {};
  const cell = (value, best) => {
    const span = document.createElement("span");
    span.className = "solve-cell";
    span.textContent = fmtAvg(value);
    if (value === "DNF") span.classList.add("dnf");
    if (best !== null && value !== "DNF" && value !== null && Math.round(value) === Math.round(best)) {
      span.classList.add("best");
    }
    return span;
  };
  li.append(idx, time, cell(rollup.ao5, summary.bestAo5), cell(rollup.ao12, summary.bestAo12));
  return li;
}

function ensureSolveListDelegation() {
  if (el.solveList.dataset.delegated === "1") return;
  el.solveList.dataset.delegated = "1";
  el.solveList.addEventListener("click", (event) => {
    const row = event.target.closest("li[data-solve-id]");
    if (row) openModal(row.dataset.solveId);
  });
  el.solveList.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const row = event.target.closest("li[data-solve-id]");
    if (!row) return;
    event.preventDefault();
    openModal(row.dataset.solveId);
  });
}

function renderSolves() {
  ensureSolveListDelegation();
  el.solveList.replaceChildren();
  if (state.solves.length === 0) {
    const li = document.createElement("li");
    li.className = "empty-state";
    li.textContent = "no solves yet — hold space to start";
    el.solveList.appendChild(li);
    for (let g = 0; g < 5; g++) {
      const gh = document.createElement("li");
      gh.className = "solve-row solve-ghost";
      gh.setAttribute("aria-hidden", "true");
      const parts = ["·", "–––", "–––", "–––"];
      for (const p of parts) {
        const s = document.createElement("span");
        s.textContent = p;
        gh.appendChild(s);
      }
      el.solveList.appendChild(gh);
    }
    return;
  }
  const summary = historySummary();
  const fragment = document.createDocumentFragment();
  for (let i = state.solves.length - 1; i >= 0; i--) {
    fragment.appendChild(makeSolveRow(state.solves[i], i, state.solves.length, summary));
  }
  el.solveList.appendChild(fragment);
}

function appendSolveToHistory(solve) {
  if (state.solves.length === 1) {
    renderSolves();
    return;
  }
  const summary = historySummary();
  const row = makeSolveRow(solve, state.solves.length - 1, summary);
  el.solveList.prepend(row);
  updateHistoryDecorations(summary);
}

function updateHistoryDecorations(summary) {
  const byId = new Map(state.solves.map((item, index) => [item.id, { item, index }]));
  for (const existing of el.solveList.querySelectorAll("li[data-solve-id]")) {
    const entry = byId.get(existing.dataset.solveId);
    if (!entry) continue;
    const { item, index: chronIdx } = entry;
    const indexCell = existing.querySelector(".solve-index");
    if (indexCell) indexCell.textContent = String(chronIdx + 1);
    existing.classList.toggle("solve-best", item.penalty !== "DNF" && item.adjusted_ms === summary.bestMs);
    const otherBest = item.adjusted_ms === summary.bestMs ? summary.secondBestMs : summary.bestMs;
    let icon = existing.querySelector(".solve-fast");
    const isFast = summary.validCount > 1 && item.penalty !== "DNF" && item.adjusted_ms < otherBest;
    if (isFast && !icon) {
      icon = document.createElement("span");
      icon.className = "solve-fast";
      icon.textContent = "⚡";
      icon.title = "suspiciously fast";
      existing.querySelector(".solve-time")?.appendChild(icon);
    } else if (!isFast && icon) icon.remove();
    const rollup = state.rollups[chronIdx];
    const ao5 = existing.children[2];
    const ao12 = existing.children[3];
    ao5?.classList.toggle("best", summary.bestAo5 !== Infinity && rollup?.ao5 !== null && rollup?.ao5 !== "DNF" && Math.round(rollup?.ao5) === Math.round(summary.bestAo5));
    ao12?.classList.toggle("best", summary.bestAo12 !== Infinity && rollup?.ao12 !== null && rollup?.ao12 !== "DNF" && Math.round(rollup?.ao12) === Math.round(summary.bestAo12));
  }
}

function refreshSolveHistory(fromIndex = 0, removedId = null) {
  if (state.solves.length === 0) {
    renderSolves();
    return;
  }
  const summary = historySummary();
  const rowsById = new Map(
    [...el.solveList.querySelectorAll("li[data-solve-id]")].map((row) => [row.dataset.solveId, row])
  );
  if (removedId) rowsById.get(removedId)?.remove();
  const indexes = new Map(state.solves.map((solve, index) => [solve.id, index]));
  for (const [id, row] of rowsById) {
    if (!indexes.has(id)) row.remove();
  }
  const affectedEnd = Math.min(state.solves.length, fromIndex + 100);
  for (let index = fromIndex; index < affectedEnd; index++) {
    const solve = state.solves[index];
    const oldRow = rowsById.get(solve.id);
    const updated = makeSolveRow(solve, index, summary);
    if (oldRow) oldRow.replaceWith(updated);
    else if (index === state.solves.length - 1) el.solveList.prepend(updated);
  }
  updateHistoryDecorations(summary);
}

let sparkDots = null;

function ensureSparkDots() {
  if (!sparkDots) {
    sparkDots = document.createElementNS("http://www.w3.org/2000/svg", "g");
    sparkDots.id = "spark-dots";
    el.sparkline.appendChild(sparkDots);
  }
  return sparkDots;
}

function renderSparkSwarm(values, nonNull) {
  const dots = ensureSparkDots();
  dots.innerHTML = "";
  el.sparklinePath.setAttribute("d", "");
  const { min, max } = minMax(nonNull);
  const range = max - min || 1;
  const W = 320;
  const H = 44;
  const pad = 4;
  const x = (i) => pad + (i / (values.length - 1)) * (W - pad * 2);
  const y = (v) => pad + (1 - (v - min) / range) * (H - pad * 2);
  const bestVal = min;
  const worstVal = max;
  const ns = "http://www.w3.org/2000/svg";
  values.forEach((v, i) => {
    if (v === null) {
      const cx = x(i);
      const cy = pad + 1.5;
      const mark = document.createElementNS(ns, "path");
      mark.setAttribute(
        "d",
        `M${(cx - 1.8).toFixed(1)} ${(cy - 1.8).toFixed(1)}L${(cx + 1.8).toFixed(1)} ${(cy + 1.8).toFixed(1)}M${(cx + 1.8).toFixed(1)} ${(cy - 1.8).toFixed(1)}L${(cx - 1.8).toFixed(1)} ${(cy + 1.8).toFixed(1)}`
      );
      mark.setAttribute("stroke", "var(--bad)");
      mark.setAttribute("stroke-width", "1.1");
      mark.setAttribute("opacity", "0.75");
      dots.appendChild(mark);
      return;
    }
    const dot = document.createElementNS(ns, "circle");
    dot.setAttribute("cx", x(i).toFixed(1));
    dot.setAttribute("cy", y(v).toFixed(1));
    dot.setAttribute("r", v === bestVal || v === worstVal ? "2.6" : "2");
    if (v === bestVal) {
      dot.setAttribute("fill", "var(--ok)");
    } else if (v === worstVal) {
      dot.setAttribute("fill", "var(--bad)");
    } else {
      dot.setAttribute("fill", "var(--accent)");
      dot.setAttribute("opacity", "0.55");
    }
    dot.setAttribute("stroke", "var(--face-deep)");
    dot.setAttribute("stroke-width", "0.8");
    const label = document.createElementNS(ns, "title");
    label.textContent = formatTime(v);
    dot.appendChild(label);
    dots.appendChild(dot);
  });
}

function renderSparkline() {
  const values = state.solves.map((s) =>
    s.penalty === "DNF" ? null : s.adjusted_ms
  );
  const nonNull = values.filter((v) => v !== null);
  const show = nonNull.length >= 2;
  const swarm = state.settings.sparkMode === "swarm";
  el.sparklineBest.classList.toggle("hidden", !show || swarm);
  el.sparklineWorst.classList.toggle("hidden", !show || swarm);
  el.sparkEmpty.hidden = show;
  const dots = ensureSparkDots();
  if (!show) {
    dots.innerHTML = "";
    el.sparklinePath.setAttribute("d", "");
    return;
  }
  if (swarm) {
    renderSparkSwarm(values, nonNull);
    return;
  }
  dots.innerHTML = "";
  const { min, max } = minMax(nonNull);
  const range = max - min || 1;
  const W = 320;
  const H = 44;
  const pad = 2;
  const x = (i) => pad + (i / (values.length - 1)) * (W - pad * 2);
  const y = (v) => pad + (1 - (v - min) / range) * (H - pad * 2);

  let d = "";
  let started = false;
  values.forEach((v, i) => {
    if (v === null) {
      started = false;
      return;
    }
    d += `${started ? " L" : " M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
    started = true;
  });
  el.sparklinePath.setAttribute("d", d);

  const bestVal = min;
  const worstVal = max;
  const bestIdx = values.indexOf(bestVal);
  const worstIdx = values.lastIndexOf(worstVal);
  el.sparklineBest.setAttribute("cx", x(bestIdx));
  el.sparklineBest.setAttribute("cy", y(bestVal));
  el.sparklineWorst.setAttribute("cx", x(worstIdx));
  el.sparklineWorst.setAttribute("cy", y(worstVal));
}

function findSolve(id) {
  return state.solves.find((s) => s.id === id);
}

async function patchPenalty(solve, penalty) {
  const solveIndex = state.solves.findIndex((item) => item.id === solve.id);
  const next = solve.penalty === penalty ? "NONE" : penalty;
  const updated = await store.patchSolve(solve.id, next);
  updateSyncBadge();
  const found = findSolve(solve.id);
  if (found) {
    found.penalty = updated.penalty;
    found.adjusted_ms = updated.adjusted_ms;
  }
  recomputeRollupsFrom(Math.max(0, solveIndex));
  renderStats(computeSession());
  refreshSolveHistory(Math.max(0, solveIndex));
  renderSparkline();
  renderSessionList();
}

async function deleteSolve(target) {
  const id = target.id || target;
  const solveIndex = state.solves.findIndex((solve) => solve.id === id);
  await store.deleteSolve(id);
  updateSyncBadge();
  state.solves = state.solves.filter((solve) => solve.id !== id);
  state.rollups.splice(Math.max(0, solveIndex), 1);
  recomputeRollupsFrom(Math.max(0, solveIndex));
  const active = state.sessions.find((session) => session.id === state.sessionId);
  if (active) active.solve_count = state.solves.length;
  renderStats(computeSession());
  refreshSolveHistory(Math.max(0, solveIndex), id);
  renderSparkline();
  renderSessionList();
}

/* ---------- modal ---------- */

function solveNumber(id) {
  const pos = state.solves.findIndex((s) => s.id === id);
  if (pos === -1) return "";
  return String(pos + 1).padStart(2, "0");
}

function openModal(id) {
  state.activeSolveId = id;
  renderModal();
  el.modal.hidden = false;
}

function closeModal() {
  el.modal.hidden = true;
  el.rollupPop.hidden = true;
  state.activeSolveId = null;
}

let shortcutPreviousFocus = null;

function openShortcuts() {
  shortcutPreviousFocus = document.activeElement;
  closeOtherPops(null);
  el.shortcutsModal.hidden = false;
  const close = el.shortcutsModal.querySelector("button[data-close-shortcuts]");
  if (close) close.focus();
}

function closeShortcuts() {
  el.shortcutsModal.hidden = true;
  const previousFocus = shortcutPreviousFocus;
  shortcutPreviousFocus = null;
  if (previousFocus === el.shortcutHint) {
    el.instrument.tabIndex = -1;
    el.instrument.focus({ preventScroll: true });
  } else if (previousFocus && document.contains(previousFocus)) {
    previousFocus.focus();
  }
}

let actionResolve = null;

function resolveAction(result) {
  if (!actionResolve) return;
  el.actionModal.hidden = true;
  const resolve = actionResolve;
  actionResolve = null;
  resolve(result);
}

function openActionConfirm(title, text, confirmLabel) {
  return new Promise((resolve) => {
    el.actionTitle.textContent = title;
    el.actionText.textContent = text;
    el.actionConfirm.textContent = confirmLabel;
    el.actionModal.hidden = false;
    el.actionCancel.focus();
    actionResolve = resolve;
  });
}

function openSessionModal() {
  if (state.phase !== "idle") return;
  const session = state.sessions.find((s) => s.id === state.sessionId);
  if (!session) return;
  closeOtherPops(null);
  el.sessionName.value = session.name;
  const created = session.created_at ? formatStamp(session.created_at) : "";
  el.sessionMeta.textContent = `${session.solve_count} solves${created ? ` · created ${created}` : ""}`;
  el.sessionModal.hidden = false;
  el.sessionName.focus();
}

function closeSessionModal() {
  el.sessionModal.hidden = true;
}

async function onSaveSessionName() {
  const name = el.sessionName.value.trim();
  if (!name) return;
  try {
    const updated = await store.renameSession(state.sessionId, name);
    const session = state.sessions.find((s) => s.id === state.sessionId);
    if (session) {
      session.name = updated.name;
      session.solve_count = updated.solve_count;
    }
    renderSessionList();
    closeSessionModal();
  } catch (err) {
    el.sessionMeta.textContent = `rename failed: ${err.message}`;
  }
}

async function onClearSession() {
  const session = state.sessions.find((s) => s.id === state.sessionId);
  if (!session) return;
  const ok = await openActionConfirm(
    "clear solves",
    `Delete all ${session.solve_count} solves in "${session.name}"? This cannot be undone.`,
    "clear"
  );
  if (!ok) return;
  closeSessionModal();
  await store.clearSolves(state.sessionId);
  updateSyncBadge();
  state.lastSolveId = null;
  el.penaltyBar.hidden = true;
  state.solves = [];
  state.rollups = [];
  const active = state.sessions.find((item) => item.id === state.sessionId);
  if (active) active.solve_count = 0;
  renderStats(computeSession());
  renderSolves();
  renderSparkline();
  renderSessionList();
}

async function onDeleteSession() {
  const session = state.sessions.find((s) => s.id === state.sessionId);
  if (!session) return;
  const ok = await openActionConfirm(
    "delete session",
    `Delete "${session.name}" and its ${session.solve_count} solves? This cannot be undone.`,
    "delete"
  );
  if (!ok) return;
  closeSessionModal();
  await store.deleteSession(state.sessionId);
  updateSyncBadge();
  state.lastSolveId = null;
  el.penaltyBar.hidden = true;
  await loadSessionsForEvent();
}

function renderModal() {
  const solve = findSolve(state.activeSolveId);
  if (!solve) return;
  el.modalTitle.textContent = `solve · #${solveNumber(solve.id)}`;
  el.modalTime.textContent = formatSolveTime(solve);
  el.modalTime.className = `modal-time ${penaltyClass(solve.penalty)}`;
  const fast = isAbnormalFastSolve(solve);
  el.modalTime.classList.toggle("fast", fast);
  el.modalTime.title = fast ? "suspiciously fast" : "";
  el.modalScramble.textContent = solve.scramble;
  el.modalScramble.title = solve.scramble;
  el.modalPlusTwo.classList.toggle("active", solve.penalty === "PLUS_TWO");
  el.modalDnf.classList.toggle("active", solve.penalty === "DNF");

  const stamp = formatStamp(solve.solved_at);
  const ago = timeAgo(solve.solved_at);
  el.metaSolved.textContent = stamp ? `${stamp} · ${ago}` : "—";

  const rank = solveRank(solve);
  el.metaRank.textContent = rank ? `${rank.rank} of ${rank.of}` : "—";

  const mean = sessionMean();
  const dev = el.metaDeviation;
  if (mean === null || solve.penalty === "DNF") {
    dev.textContent = "—";
    dev.className = "";
  } else {
    const diff = solve.adjusted_ms - mean;
    const sign = diff > 0 ? "+" : diff < 0 ? "−" : "±";
    dev.textContent = `${sign}${formatTime(Math.abs(Math.round(diff)))}`;
    dev.className = diff > 0 ? "dev-slow" : "dev-fast";
  }

  const moves = solve.scramble.trim().split(/\s+/).filter(Boolean).length;
  el.metaMoves.textContent = String(moves);
  el.metaSession.textContent = sessionName(state.sessionId) || "—";

  const idx = state.solves.findIndex((s) => s.id === solve.id);
  const r = idx >= 0 && state.rollups[idx] ? state.rollups[idx] : {};
  el.modalMo3.textContent = `mo3 ${fmtAvg(r.mo3)}`;
  el.modalAo5.textContent = `ao5 ${fmtAvg(r.ao5)}`;
  el.modalAo12.textContent = `ao12 ${fmtAvg(r.ao12)}`;
  el.rollupPop.hidden = true;
  Object.values(ROLLUP_BTNS).forEach((b) => b.removeAttribute("data-active"));
  rollupOpen = null;
}

function rollupBreakdown(n, trim) {
  const solve = findSolve(state.activeSolveId);
  const idx = state.solves.findIndex((s) => s.id === solve.id);
  if (idx < 0) return null;
  const win = state.solves.slice(0, idx + 1).slice(-n);
  if (win.length < n) {
    return { win, dropped: new Set(), avg: null };
  }
  const dnf = win.filter((s) => s.penalty === "DNF").length;
  const dnfLimit = trim ? 2 : 1;
  const avg = dnf >= dnfLimit ? "DNF" : rolling(state.solves.slice(0, idx + 1), n, trim);
  const dropped = new Set();
  if (trim && dnf < dnfLimit) {
    const nonDnf = win
      .map((s, i) => ({ i, ms: s.adjusted_ms }))
      .filter((x) => win[x.i].penalty !== "DNF")
      .sort((a, b) => a.ms - b.ms);
    if (dnf === 1) {
      if (nonDnf.length) dropped.add(nonDnf[0].i);
      win.forEach((s, i) => {
        if (s.penalty === "DNF") dropped.add(i);
      });
    } else if (nonDnf.length >= 2) {
      dropped.add(nonDnf[0].i);
      dropped.add(nonDnf[nonDnf.length - 1].i);
    }
  }
  return { win, dropped, avg };
}

function renderRollup(n, trim) {
  const b = rollupBreakdown(n, trim);
  if (!b) return;
  const label = `ao${n}`;
  el.rollupTitle.textContent =
    b.avg === null || b.avg === undefined
      ? `current ${label}`
      : `current ${label} · ${b.avg === "DNF" ? "DNF" : formatTime(Math.round(b.avg), 2)}`;
  el.rollupList.innerHTML = "";
  b.win.forEach((s, i) => {
    const li = document.createElement("li");
    if (b.dropped.has(i)) li.classList.add("rollup-drop");
    const num = document.createElement("span");
    num.className = "rollup-num";
    num.textContent = String(state.solves.indexOf(s) + 1);
    const t = document.createElement("span");
    t.className = "rollup-time" + (s.penalty === "DNF" ? " dnf" : "");
    t.textContent = formatSolveTime(s);
    li.append(num, t);
    if (b.dropped.has(i)) {
      const tag = document.createElement("span");
      tag.className = "rollup-tag";
      tag.textContent = "drop";
      li.appendChild(tag);
    }
    el.rollupList.appendChild(li);
  });
}

let rollupOpen = null;
const ROLLUP_BTNS = { 3: el.modalMo3, 5: el.modalAo5, 12: el.modalAo12 };

function toggleRollup(n, trim) {
  if (rollupOpen === n) {
    el.rollupPop.hidden = true;
    rollupOpen = null;
    Object.values(ROLLUP_BTNS).forEach((b) => b.removeAttribute("data-active"));
    return;
  }
  renderRollup(n, trim);
  el.rollupPop.hidden = false;
  rollupOpen = n;
  Object.entries(ROLLUP_BTNS).forEach(([k, b]) =>
    b.setAttribute("data-active", k === String(n) ? "true" : "false")
  );
}

el.modalMo3.addEventListener("click", () => toggleRollup(3, false));
el.modalAo5.addEventListener("click", () => toggleRollup(5, true));
el.modalAo12.addEventListener("click", () => toggleRollup(12, true));

async function onModalPenalty(penalty) {
  const solve = findSolve(state.activeSolveId);
  if (!solve) return;
  await patchPenalty(solve, penalty);
  renderModal();
}

async function onModalDelete() {
  const solve = findSolve(state.activeSolveId);
  if (!solve) return;
  closeModal();
  await deleteSolve(solve);
}

/* ---------- penalty bar ---------- */

function showPenaltyBar(solveId) {
  state.lastSolveId = solveId;
  el.penaltyBar.hidden = false;
}

async function onBarPenalty(penalty) {
  if (state.lastSolveId == null) return;
  const solve = findSolve(state.lastSolveId);
  if (!solve) return;
  await patchPenalty(solve, penalty);
  el.penaltyBar.hidden = true;
}

/* ---------- timer ---------- */

function setHint(text) {
  el.hint.innerHTML = text;
}

function tickReadout(ms) {
  el.readout.textContent = formatTime(ms, 2);
}

function animateTick() {
  el.readout.classList.remove("tick");
  void el.readout.offsetWidth;
  el.readout.classList.add("tick");
}

function phase(next) {
  state.phase = next;
  el.instrument.classList.remove("armed", "running", "flash-ok", "flash-bad");
  const shortcutHidden = next !== "idle";
  el.shortcutHint.classList.toggle("shortcut-hidden", shortcutHidden);
  el.shortcutHint.tabIndex = shortcutHidden ? -1 : 0;
  el.shortcutHint.setAttribute("aria-hidden", shortcutHidden ? "true" : "false");
  if (next === "armed") {
    el.instrument.classList.add("armed");
    setHint("release to start");
  } else if (next === "running") {
    el.instrument.classList.add("running");
    setHint("press to stop");
  } else {
    setHint(IDLE_HINT);
    if (serverRefreshPending) queueMicrotask(refreshServerStateWhenIdle);
  }
}

function holdStart() {
  if (state.phase !== "idle") return;
  state.holding = true;
  el.penaltyBar.hidden = true;
  state.holdTimer = setTimeout(() => {
    if (state.holding) phase("armed");
  }, ARMED_MS);
}

function holdCancel() {
  state.holding = false;
  clearTimeout(state.holdTimer);
  state.holdTimer = null;
  if (state.phase === "armed") phase("idle");
}

function cancelRun() {
  const active = state.phase === "running" || state.phase === "armed";
  state.holding = false;
  clearTimeout(state.holdTimer);
  state.holdTimer = null;
  if (!active) return;
  cancelAnimationFrame(state.raf);
  state.elapsedMs = 0;
  phase("idle");
  tickReadout(0);
  setHint("solve discarded · same scramble");
  setTimeout(() => {
    if (state.phase === "idle") phase("idle");
  }, 1400);
}

function startRun() {
  clearTimeout(state.holdTimer);
  state.holdTimer = null;
  if (state.phase !== "armed") return;
  state.startMs = performance.now();
  state.elapsedMs = 0;
  phase("running");
  if (!state.pendingScramble) prefetchScramble();
  const step = () => {
    if (state.phase !== "running") return;
    state.elapsedMs = performance.now() - state.startMs;
    tickReadout(state.elapsedMs);
    state.raf = requestAnimationFrame(step);
  };
  state.raf = requestAnimationFrame(step);
}

async function stopRun(penalty = "NONE") {
  if (state.phase !== "running") return;
  cancelAnimationFrame(state.raf);
  const elapsed = state.elapsedMs;
  const beforeBests = penalty === "DNF" ? null : sessionBests(state.solves, state.rollups);
  phase("stopping");
  animateTick();
  el.readout.textContent = formatTime(elapsed, 3);
  try {
    const saved = await store.createSolve({
      session_id: state.sessionId,
      scramble: el.scramble.textContent,
      time_ms: Math.max(1, Math.round(elapsed)),
      penalty,
    });
    appendSolveToSession(saved);
    nextScramble();
    updateSyncBadge();
    if (penalty === "DNF") {
      el.instrument.classList.add("flash-dnf");
      setTimeout(() => el.instrument.classList.remove("flash-dnf"), 500);
    } else {
      el.instrument.classList.add("flash-ok");
      setTimeout(() => el.instrument.classList.remove("flash-ok"), 260);
    }
    renderStats(computeSession());
    appendSolveToHistory(saved);
    renderSparkline();
    renderSessionList();
    if (beforeBests) {
      const afterBests = sessionBests(state.solves, state.rollups);
      const records = [];
      for (const k of ["time", "mo3", "ao5", "ao12", "ao100"]) {
        const a = afterBests[k];
        const b = beforeBests[k];
        if (a !== null && (b === null || a < b)) records.push({ type: k, value: a });
      }
      if (records.length) {
        rememberRecord(records);
        if (window.celebrate) window.celebrate(records);
      }
    }
    showPenaltyBar(saved.id);
    if (penalty !== "DNF" && (isAbnormalSolve(saved.id) || isAbnormalFastSolve(saved))) {
      await confirmUnusualSolve(saved.id);
    }
  } catch (err) {
    el.instrument.classList.add("flash-bad");
    setHint("failed to save — " + err.message);
    setTimeout(() => {
      if (state.phase === "idle") phase("idle");
    }, 900);
    nextScramble();
    return;
  }
  phase("idle");
  if (penalty === "DNF") {
    setHint("recorded as DNF");
    setTimeout(() => {
      if (state.phase === "idle") phase("idle");
    }, 1500);
  }
}

const RECORD_KEY = "x3.lastRecord";
const REC_LABELS = { time: "PB", mo3: "mo3", ao5: "ao5", ao12: "ao12", ao100: "ao100" };

function rememberRecord(records) {
  try {
    localStorage.setItem(
      RECORD_KEY,
      JSON.stringify(records.map((r) => ({ type: r.type, value: r.value })))
    );
  } catch (err) {
    /* ignore */
  }
  renderRecordCard(records);
}

function renderRecordCard(records) {
  let card = document.getElementById("record-card");
  if (!card) {
    card = document.createElement("div");
    card.id = "record-card";
    card.className = "record-card";
    document.body.appendChild(card);
    const title = document.createElement("div");
    title.className = "record-card-title";
    title.textContent = "last record";
    const body = document.createElement("div");
    body.className = "record-card-body";
    const dismiss = document.createElement("button");
    dismiss.className = "record-card-dismiss";
    dismiss.textContent = "✕";
    dismiss.title = "dismiss";
    dismiss.addEventListener("click", () => {
      try {
        localStorage.removeItem(RECORD_KEY);
      } catch (err) {
        /* ignore */
      }
      card.remove();
    });
    card.append(title, body, dismiss);
  }
  const body = card.querySelector(".record-card-body");
  body.innerHTML = "";
  for (const r of records) {
    const row = document.createElement("div");
    const label = document.createElement("span");
    label.className = "rec-label";
    label.textContent = REC_LABELS[r.type] || r.type;
    const value = document.createElement("span");
    value.className = "rec-value";
    value.textContent = formatTime(Math.round(r.value));
    row.append(label, value);
    body.appendChild(row);
  }
  card.classList.add("show");
}

function initRecordCard() {
  try {
    const raw = localStorage.getItem(RECORD_KEY);
    if (raw) {
      const records = JSON.parse(raw);
      if (records && records.length) renderRecordCard(records);
    }
  } catch (err) {
    /* ignore */
  }
}

function sessionBests(solves, existingRollups = null) {
  let bestTime = null;
  for (const solve of solves) {
    if (solve.penalty !== "DNF" && (bestTime === null || solve.adjusted_ms < bestTime)) {
      bestTime = solve.adjusted_ms;
    }
  }
  const rollups = existingRollups || buildRollups(solves);
  const bestRoll = (k) => {
    let best = null;
    for (const r of rollups) {
      const v = r[k];
      if (v === null || v === "DNF") continue;
      if (best === null || v < best) best = v;
    }
    return best;
  };
  return {
    time: bestTime,
    mo3: bestRoll("mo3"),
    ao5: bestRoll("ao5"),
    ao12: bestRoll("ao12"),
    ao100: bestRoll("ao100"),
  };
}

function isAbnormalSolve(solveId) {
  const solve = findSolve(solveId);
  if (!solve || solve.penalty === "DNF") return false;
  const valid = state.solves
    .filter((s) => s.penalty !== "DNF" && s.id !== solveId)
    .map((s) => s.adjusted_ms);
  if (valid.length < 5) return false;
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  const sd = Math.sqrt(valid.reduce((a, b) => a + (b - mean) ** 2, 0) / valid.length) || 1;
  return solve.adjusted_ms > mean + 2.5 * sd;
}

function isAbnormalFastSolve(solve) {
  if (!solve || solve.penalty === "DNF") return false;
  let otherBest = Infinity;
  let count = 0;
  for (const other of state.solves) {
    if (other.penalty === "DNF" || other.id === solve.id) continue;
    count++;
    if (other.adjusted_ms < otherBest) otherBest = other.adjusted_ms;
  }
  return count > 0 && solve.adjusted_ms < otherBest;
}

function confirmUnusualSolve(solveId) {
  const solve = findSolve(solveId);
  const valid = state.solves
    .filter((s) => s.penalty !== "DNF" && s.id !== solveId)
    .map((s) => s.adjusted_ms);
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  const fast = isAbnormalFastSolve(solve);
  const best = valid.length ? minMax(valid).min : null;
  el.confirmTime.textContent = formatSolveTime(solve);
  el.confirmTime.className = "modal-time";
  el.confirmText.textContent =
    fast
      ? `${formatTime(Math.round(solve.adjusted_ms), 2)} is faster than your previous best (${formatTime(
          Math.round(best),
          2
        )}). Was that solve right?`
      : `${formatTime(Math.round(solve.adjusted_ms), 2)} is well above your ~${formatTime(
          Math.round(mean),
          2
        )} average. Was that solve right?`;
  el.confirmModal.hidden = false;
  return new Promise((resolve) => {
    el.confirmKeep.onclick = () => {
      el.confirmModal.hidden = true;
      resolve();
    };
    el.confirmRedo.onclick = async () => {
      el.confirmModal.hidden = true;
      el.penaltyBar.hidden = true;
      await deleteSolve(solveId);
      resolve();
    };
  });
}

/* ---------- input ---------- */

function inputContextActive(e) {
  const isControl = (node) =>
    node &&
    typeof node.closest === "function" &&
    node.closest("button, input, select, textarea, [contenteditable='true'], [role='button']");
  const overlays = [
    el.modal,
    el.confirmModal,
    el.themesPop,
    el.settingsPop,
    el.sessionPop,
    el.eventPop,
    el.profilePop,
    el.rollupPop,
    el.shortcutsModal,
    el.sessionModal,
    el.actionModal,
  ];
  const isHistory = (node) =>
    node && typeof node.closest === "function" && node.closest(".history");
  return (
    (el.drawer && el.drawer.classList.contains("open")) ||
    overlays.some((node) => node && !node.hidden) ||
    isControl(e.target) ||
    isControl(document.activeElement) ||
    isHistory(e.target) ||
    isHistory(document.activeElement)
  );
}

function helpContextBlocked(e) {
  const isTyping = (node) =>
    node &&
    typeof node.closest === "function" &&
    node.closest("input, textarea, select, [contenteditable='true']");
  return (
    state.phase !== "idle" ||
    (el.drawer && el.drawer.classList.contains("open")) ||
    [el.modal, el.confirmModal, el.sessionModal, el.actionModal, el.shortcutsModal].some(
      (n) => n && !n.hidden
    ) ||
    isTyping(e.target) ||
    isTyping(document.activeElement)
  );
}

function canUseGlobalShortcut(e) {
  return (
    e.type === "keydown" &&
    !e.repeat &&
    !e.isComposing &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    (!e.shiftKey || e.key === "?") &&
    !inputContextActive(e)
  );
}

let shortcutPenaltyBusy = false;

async function applyShortcutPenalty(penalty) {
  if (
    shortcutPenaltyBusy ||
    state.phase !== "idle" ||
    el.penaltyBar.hidden ||
    state.lastSolveId == null
  ) {
    return;
  }
  const solve = findSolve(state.lastSolveId);
  if (!solve) return;
  shortcutPenaltyBusy = true;
  try {
    await patchPenalty(solve, penalty);
  } catch (err) {
    setHint(`failed to mark solve: ${err.message}`);
  } finally {
    shortcutPenaltyBusy = false;
  }
}

function handleKey(e) {
  if (e.code === "Escape") {
    if (!el.shortcutsModal.hidden) {
      closeShortcuts();
      return;
    }
    if (!el.actionModal.hidden) {
      resolveAction(false);
      return;
    }
    if (!el.sessionModal.hidden) {
      closeSessionModal();
      return;
    }
    if (!el.confirmModal.hidden) {
      el.confirmKeep.click();
      return;
    }
    if (!el.modal.hidden) {
      closeModal();
      return;
    }
    if (el.drawer.classList.contains("open")) {
      setDrawer(false);
      return;
    }
    const anyPop = [
      el.themesPop,
      el.settingsPop,
      el.sessionPop,
      el.eventPop,
      el.profilePop,
      el.rollupPop,
    ].some(
      (p) => p && !p.hidden
    );
    if (anyPop) {
      closeOtherPops(null);
      return;
    }
    cancelRun();
    return;
  }

  // Help is non-destructive, so it stays reachable even with a button focused.
  if (
    e.type === "keydown" &&
    e.key === "?" &&
    !e.repeat &&
    !e.isComposing &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !helpContextBlocked(e)
  ) {
    e.preventDefault();
    openShortcuts();
    return;
  }

  if (canUseGlobalShortcut(e)) {
    const key = e.key;
    const lower = key.toLowerCase();
    if (state.phase === "idle") {
      if (lower === "r" || key === "ArrowRight") {
        e.preventDefault();
        nextScramble();
        return;
      }
      if (lower === "p" || key === "ArrowLeft") {
        e.preventDefault();
        prevScramble();
        return;
      }
      if (key === "2") {
        e.preventDefault();
        void applyShortcutPenalty("PLUS_TWO");
        return;
      }
      if (lower === "d") {
        e.preventDefault();
        void applyShortcutPenalty("DNF");
        return;
      }
    }
  }

  if (e.code !== "Space") return;
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) {
    if (e.type === "keyup") holdCancel();
    return;
  }
  if (inputContextActive(e)) {
    if (e.type === "keyup") holdCancel();
    return;
  }
  e.preventDefault();
  if (e.type === "keydown" && !e.repeat) {
    if (state.phase === "running") {
      stopRun();
    } else {
      holdStart();
    }
  } else if (e.type === "keyup") {
    if (state.phase === "running") return;
    if (state.phase === "armed") {
      startRun();
    }
    state.holding = false;
    clearTimeout(state.holdTimer);
    state.holdTimer = null;
  }
}

function releasePointer(e) {
  const target = e.currentTarget;
  if (!target || e.pointerId == null || typeof target.releasePointerCapture !== "function") return;
  try {
    target.releasePointerCapture(e.pointerId);
  } catch (err) {
    /* pointer capture may already be gone */
  }
}

function handlePointer(e) {
  if (e.type === "pointerdown") {
    const target = e.target;
    if (
      target.closest &&
      (target.closest("button") ||
        target.closest("select") ||
        target.closest(".badge") ||
        target.closest(".cube"))
    ) {
      return;
    }
    if (e.currentTarget && e.pointerId != null && typeof e.currentTarget.setPointerCapture === "function") {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (err) {
        /* pointer capture is not available for every input source */
      }
    }
    if (state.phase === "running") {
      stopRun();
    } else {
      holdStart();
    }
  } else if (e.type === "pointerup") {
    if (state.phase === "armed") {
      startRun();
    }
    state.holding = false;
    clearTimeout(state.holdTimer);
    state.holdTimer = null;
    releasePointer(e);
  } else if (e.type === "pointercancel" || e.type === "lostpointercapture") {
    holdCancel();
    releasePointer(e);
  } else if (e.type === "pointerleave") {
    holdCancel();
    releasePointer(e);
  }
}

/* ---------- wiring ---------- */

document.addEventListener("keydown", handleKey);
document.addEventListener("keyup", handleKey);
window.addEventListener("blur", holdCancel);
el.instrument.addEventListener("pointerdown", handlePointer);
el.instrument.addEventListener("pointerup", handlePointer);
el.instrument.addEventListener("pointercancel", handlePointer);
el.instrument.addEventListener("lostpointercapture", handlePointer);
el.instrument.addEventListener("pointerleave", handlePointer);
el.instrument.addEventListener("contextmenu", (e) => e.preventDefault());

el.sessionBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  closeOtherPops(el.sessionPop);
  el.sessionPop.hidden = !el.sessionPop.hidden;
});
el.eventBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  closeOtherPops(el.eventPop);
  el.eventPop.hidden = !el.eventPop.hidden;
});
el.newSession.addEventListener("click", createSession);
document.addEventListener("click", (e) => {
  if (!el.sessionPop.hidden && !e.target.closest(".session-picker")) {
    el.sessionPop.hidden = true;
  }
  if (!el.eventPop.hidden && !e.target.closest(".event-picker")) {
    el.eventPop.hidden = true;
  }
  if (!el.themesPop.hidden && !e.target.closest(".themes-wrap")) {
    el.themesPop.hidden = true;
  }
  if (!el.settingsPop.hidden && !e.target.closest(".settings-wrap")) {
    el.settingsPop.hidden = true;
  }
  if (!el.profilePop.hidden && !e.target.closest(".profile-wrap")) {
    el.profilePop.hidden = true;
  }
  updatePopAria();
});

function updatePopAria() {
  const pairs = [
    [el.themesBtn, el.themesPop],
    [el.settingsBtn, el.settingsPop],
    [el.profileBtn, el.profilePop],
  ];
  for (const [btn, pop] of pairs) {
    if (btn && pop) btn.setAttribute("aria-expanded", pop.hidden ? "false" : "true");
  }
}

function closeOtherPops(keep) {
  const pops = [el.themesPop, el.settingsPop, el.sessionPop, el.eventPop, el.profilePop];
  pops.forEach((p) => {
    if (p && p !== keep) p.hidden = true;
  });
  updatePopAria();
}

function setDrawer(open) {
  el.drawer.classList.toggle("open", open);
  el.menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
}
el.menuBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const open = !el.drawer.classList.contains("open");
  if (open) closeOtherPops(null);
  setDrawer(open);
});
el.drawerClose.addEventListener("click", () => setDrawer(false));

const HISTORY_KEY = "x3.historyCollapsed";

function setHistoryCollapsed(collapsed) {
  document.body.classList.toggle("history-collapsed", collapsed);
  el.historyToggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
  try {
    localStorage.setItem(HISTORY_KEY, collapsed ? "1" : "0");
  } catch (err) {
    /* ignore */
  }
}

el.historyToggle.addEventListener("click", () => {
  setHistoryCollapsed(!document.body.classList.contains("history-collapsed"));
});

function initHistoryToggle() {
  if (!el.historyToggle) return;
  let saved = null;
  try {
    saved = localStorage.getItem(HISTORY_KEY);
  } catch (err) {
    /* ignore */
  }
  setHistoryCollapsed(saved === "0" ? false : true);
}

window.addEventListener("resize", () => {
  fitScramble();
  if (window.innerWidth > 700) setDrawer(false);
});

el.themesBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  closeOtherPops(el.themesPop);
  el.themesPop.hidden = !el.themesPop.hidden;
  if (!el.themesPop.hidden) renderThemesList(el.themesList);
  updatePopAria();
});


el.settingsBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  closeOtherPops(el.settingsPop);
  el.settingsPop.hidden = !el.settingsPop.hidden;
  updatePopAria();
});

el.exportSession.addEventListener("click", exportCurrentSession);
el.exportAll.addEventListener("click", exportAllSessions);
el.shortcutsBtn.addEventListener("click", openShortcuts);
el.shortcutHint.addEventListener("click", openShortcuts);
el.sessionManage.addEventListener("click", openSessionModal);
el.sessionSave.addEventListener("click", onSaveSessionName);
el.sessionName.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    onSaveSessionName();
  }
});
el.sessionClear.addEventListener("click", onClearSession);
el.sessionDelete.addEventListener("click", onDeleteSession);
el.sessionModal.querySelectorAll("[data-close-session]").forEach((btn) => {
  btn.addEventListener("click", closeSessionModal);
});
el.actionCancel.addEventListener("click", () => resolveAction(false));
el.actionConfirm.addEventListener("click", () => resolveAction(true));
el.actionModal.querySelectorAll("[data-close-action]").forEach((btn) => {
  btn.addEventListener("click", () => resolveAction(false));
});
el.shortcutsModal.querySelectorAll("[data-close-shortcuts]").forEach((btn) => {
  btn.addEventListener("click", closeShortcuts);
});

el.nextScramble = document.getElementById("next-scramble");
el.prevScramble = document.getElementById("prev-scramble");
el.nextScramble.addEventListener("click", () => {
  if (state.phase === "idle") nextScramble();
});
el.prevScramble.addEventListener("click", () => {
  if (state.phase === "idle") prevScramble();
});

el.penaltyBar.querySelectorAll(".penalty-btn").forEach((btn) => {
  btn.addEventListener("click", () => onBarPenalty(btn.dataset.penalty));
});

el.modal.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", closeModal);
});
el.modalPlusTwo.addEventListener("click", () => onModalPenalty("PLUS_TWO"));
el.modalDnf.addEventListener("click", () => onModalPenalty("DNF"));
el.modalDelete.addEventListener("click", onModalDelete);

el.confirmModal.querySelectorAll("[data-close-confirm]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!el.confirmModal.hidden) el.confirmKeep.click();
  });
});

async function init() {
  try {
    const savedEvent = localStorage.getItem("x3.event");
    if (savedEvent && EVENTS.some((e) => e.id === savedEvent)) {
      state.event = savedEvent;
    }
  } catch (err) {
    /* ignore */
  }
  try {
    await resumeActiveSession();
  } catch (err) {
    /* ignore */
  }
  renderAuth();
  updateSyncBadge();
  tickReadout(0);
  initSettings();
  initTheme();
  initHistoryToggle();
  initRecordCard();
  refreshThemeLists();
  const ev = EVENTS.find((e) => e.id === state.event);
  if (ev) {
    try {
      el.cube.puzzle = ev.puzzle;
      el.cube.setAttribute("puzzle", ev.puzzle);
    } catch (err) {
      /* ignore */
    }
  }
  applyEventScale();
  renderEventList();
  await loadSessionsForEvent();
  nextScramble();
  auth.init().then(async () => {
    renderAuth();
    updateSyncBadge();
    if (auth.isSignedIn()) {
      try {
        refreshServerStateWhenIdle();
      } catch (err) {
        /* keep the local timer ready if the background refresh fails */
      }
    }
  }).catch(() => {
    renderAuth();
    updateSyncBadge();
  });
}

function setAvatar(container, src) {
  if (!container) return;
  if (!src) {
    container.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
    return;
  }
  const img = document.createElement("img");
  img.className = "profile-avatar-img";
  img.src = src;
  img.alt = "";
  img.referrerPolicy = "no-referrer";
  img.draggable = false;
  img.onerror = () => setAvatar(container, "");
  container.innerHTML = "";
  container.appendChild(img);
}

function renderAuth() {
  const signedIn = auth.isSignedIn();
  const u = auth.getUser();
  el.signInBtn.hidden = signedIn;
  el.profileWrap.hidden = !signedIn;
  if (!signedIn) {
    closeOtherPops(null);
    return;
  }
  const name = (u && (u.name || u.email)) || "signed in";
  el.profilePopName.textContent = name;
  if (u && u.email && u.name && u.name !== u.email) {
    el.profileEmail.hidden = false;
    el.profileEmail.textContent = u.email;
  } else {
    el.profileEmail.hidden = true;
  }
  const picture = (u && u.picture) || "";
  setAvatar(el.profileAvatar, picture);
  setAvatar(el.profilePopAvatar, picture);
}

el.signInBtn.addEventListener("click", () => auth.login());
el.profileBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  closeOtherPops(el.profilePop);
  el.profilePop.hidden = !el.profilePop.hidden;
  updatePopAria();
});
el.signOutBtn.addEventListener("click", async () => {
  await auth.signOut();
  window.location.reload();
});

function updateSyncBadge() {
  try {
    const badge = document.getElementById("sync-badge");
    if (!badge) return;
    badge.hidden = store.pendingCount() === 0;
  } catch (err) {
    /* ignore */
  }
}

store.onSync(updateSyncBadge);

window.addEventListener("pagehide", () => {
  if (auth.isSignedIn()) auth.flush({ keepalive: true });
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && auth.isSignedIn()) {
    auth.flush({ keepalive: true });
  } else if (document.visibilityState === "visible") {
    if (auth.isSignedIn()) auth.flush();
    updateSyncBadge();
  }
});

init().catch((err) => {
  el.hint.textContent = "failed to load — " + err.message;
});

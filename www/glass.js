// Mountain Glass — a phone weather-app style screen for the resorts. Drive times start from where the phone is.
// Page 0 is the overview (all six resorts). Swipe, or tap a card, to open a resort's page;
// pages are in the same order as the overview. Tap the resort's name (or swipe back) to return.
"use strict";

const params = new URLSearchParams(location.search);
const pager = document.getElementById("pager");
const skySVG = document.getElementById("sky");
const snowCanvas = document.getElementById("snow"), snowCtx = snowCanvas.getContext("2d");

let D = null;                 // latest data
let S = 1, W = 1920;          // stage scale and design width
let hourMode = "pop";         // hourly row: "pop" (chance of precip) or "snow" (snowfall per hour) — tap to switch
const alertIndex = {};        // which alert each card is showing
let tickerIndex = 0;
let built = false;

// ---------------- time helpers ----------------
function now() {
  const t = params.get("time");                 // ?time=06:30 for testing the sky
  if (!t) return new Date();
  const [h, m] = t.split(":").map(Number), x = new Date(); x.setHours(h, m || 0, 0, 0); return x;
}
const hhmm = (d, h24) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: !h24 });
const hourLabel = (iso, h24) => {
  const d = new Date(iso);
  return h24 ? `${String(d.getHours()).padStart(2, "0")}:00` : d.toLocaleTimeString([], { hour: "numeric", hour12: true }).replace(/\s/g, " ");
};
const dayLabel = iso => new Date(iso + "T12:00").toLocaleDateString([], { weekday: "short" });
const fmtDrive = m => m == null ? "—" : (Math.floor(m / 60) ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m` : `${m}m`);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// ---------------- time of day (living sky) ----------------
function phase() {
  const w = D?.resorts.find(r => r.weather?.data?.sunrise)?.weather.data;
  const t = now(), m = t.getHours() * 60 + t.getMinutes();
  const mins = s => { const d = new Date(s); return d.getHours() * 60 + d.getMinutes(); };
  const sr = w ? mins(w.sunrise) : 7 * 60, ss = w ? mins(w.sunset) : 16 * 60 + 40;
  if (m >= sr - 50 && m < sr + 100) return "morning";
  if (m >= sr + 100 && m < ss - 80) return "day";
  if (m >= ss - 80 && m < ss + 40) return "evening";
  return "night";
}
const PALETTES = {
  night:   { sky: ["#0e1f63", "#2346a8", "#3a68cc", "#21408f"], glow: "#8fb4ff", far: ["#a9c0f0", "#6286d4", "#3d62b8"],
             mid: ["#c9d8ff", "#7e9de4", "#3d5fb4", "#22418e"], near: ["#dfe9ff", "#9fb7ea", "#4b69b8"], card: "rgba(9, 22, 66, .58)", stars: 1, rim: "#cfe0ff", deep: "#0b1a4a" },
  morning: { sky: ["#3b4f9e", "#7d86c9", "#e7a8b8", "#f6c9a8"], glow: "#ffd6b0", far: ["#f3d6dc", "#b9a7d0", "#8c84bf"],
             mid: ["#fbe6e6", "#a99ccd", "#6f6aa8", "#4b4a8a"], near: ["#fff3ef", "#d9cbe6", "#8f86c0"], card: "rgba(44, 40, 104, .45)", stars: .25, rim: "#ffd9c0", deep: "#2a2c6a" },
  day:     { sky: ["#1f5fc9", "#3f86e6", "#7db6f5", "#bfe0ff"], glow: "#ffffff", far: ["#eef5ff", "#a7c6ee", "#7aa3dc"],
             mid: ["#ffffff", "#b8d0f0", "#6f95cf", "#456eb2"], near: ["#ffffff", "#dce8f8", "#9db7de"], card: "rgba(16, 52, 120, .42)", stars: 0, rim: "#ffffff", deep: "#1c4c9c" },
  evening: { sky: ["#1d2466", "#4a3f8f", "#c0628a", "#f39a6b"], glow: "#ffb08a", far: ["#f6c4b0", "#a586b8", "#6a5a9c"],
             mid: ["#ffd9c7", "#9c7fb4", "#5b4c8f", "#3a3370"], near: ["#ffe9df", "#c8b0d6", "#6f5f9f"], card: "rgba(30, 22, 80, .5)", stars: .5, rim: "#ffc9a8", deep: "#221a58" },
};

// ---------------- the snowboarder ----------------
// A few poses that change with the time of day, and swap every 20 minutes within it.
const POSES = { morning: ["point", "stand"], day: ["cheer", "carry"], evening: ["stand", "sit"], night: ["sit", "stand"] };
function currentPose() {
  const t = now(), slot = Math.floor((t.getHours() * 60 + t.getMinutes()) / 20) % 2;
  return params.get("pose") || POSES[phase()][slot];
}
function rider(pose, x, y, k, rim) {
  const board = (bx, by, rot, len = 214) => `<g transform="rotate(${rot} ${bx + 22} ${by + len / 2})">
      <rect x="${bx}" y="${by}" width="44" height="${len}" rx="22" fill="url(#gBoard)"/>
      <rect x="${bx}" y="${by}" width="44" height="${len}" rx="22" fill="none" stroke="#5a1520" stroke-opacity=".35" stroke-width="3"/>
      <path d="M${bx + 10} ${by + len * .25}h24M${bx + 10} ${by + len * .72}h24" stroke="#2a0e17" stroke-width="7" stroke-linecap="round" opacity=".7"/></g>`;
  const legs = `<path d="M-30 52 C-34 100 -38 128 -40 160 L-12 162 C-8 130 -4 104 2 74 Z" fill="url(#gPants)"/>
      <path d="M2 74 C8 104 14 130 16 162 L44 160 C42 126 38 96 34 54 Z" fill="url(#gPants)"/>
      <path d="M-46 158h40l4 10h-48Z M12 158h40l4 10h-48Z" fill="#0e1430"/>`;
  const torso = `<path d="M-44 -50 C-58 -10 -50 40 -42 66 C-10 76 20 76 44 64 C52 30 54 -14 40 -50 C20 -64 -24 -64 -44 -50 Z" fill="url(#gJacket)"/>
      <path d="M-2 -58 C-4 -10 -2 30 0 72" stroke="#0e1f55" stroke-width="3" opacity=".45"/>`;
  const head = `<path d="M-30 -56 C-26 -70 22 -70 28 -56 C14 -48 -16 -48 -30 -56 Z" fill="#2a4590"/>
      <ellipse cx="0" cy="-84" rx="24" ry="27" fill="#1d1512"/>
      <path d="M-22 -76 C-10 -64 10 -64 22 -76 L22 -70 C10 -58 -10 -58 -22 -70Z" fill="#2c4a9a"/>
      <path d="M-25 -88 C-24 -122 24 -122 25 -88 C10 -94 -10 -94 -25 -88 Z" fill="#ffb347"/>
      <path d="M-25 -90 C-10 -96 10 -96 25 -90 L25 -82 C10 -88 -10 -88 -25 -82 Z" fill="#e0862c"/>
      <circle cx="0" cy="-121" r="7" fill="#ffd27a"/>`;
  const glow = `<path d="M42 -48 C54 -12 52 30 44 62" stroke="${rim}" stroke-width="4" fill="none" opacity=".55" stroke-linecap="round"/>`;
  const mitt = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="10" fill="#141a33"/>`;
  const arm = (d) => `<path d="${d}" fill="url(#gJacket)"/>`;
  const armDownL = arm("M-42 -44 C-58 -18 -60 12 -56 40 L-42 42 C-42 14 -38 -10 -30 -26 Z") + mitt(-49, 44);
  const armOnBoardR = arm("M36 -44 C58 -30 70 -6 78 12 L66 22 C56 6 44 -10 30 -20 Z") + mitt(74, 20);
  let body;
  if (pose === "point") {          // board planted, pointing up at the peaks
    body = board(70, -40, -8) + legs + torso + armOnBoardR
      + arm("M-40 -46 C-62 -66 -84 -96 -98 -124 L-86 -132 C-70 -106 -50 -80 -28 -60 Z") + mitt(-94, -132) + head + glow;
  } else if (pose === "cheer") {   // arms up, board lying in the snow behind
    body = board(-22, 40, 92, 220) + legs + torso
      + arm("M-40 -46 C-60 -76 -72 -104 -78 -134 L-64 -138 C-56 -110 -44 -84 -26 -60 Z") + mitt(-72, -142)
      + arm("M40 -46 C60 -76 72 -104 78 -134 L64 -138 C56 -110 44 -84 26 -60 Z") + mitt(72, -142) + head + glow;
  } else if (pose === "carry") {   // board tucked under the right arm
    body = legs + torso + armDownL + board(18, -100, 84, 220)
      + arm("M34 -44 C50 -26 56 -4 58 18 L44 22 C42 2 38 -16 26 -30 Z") + mitt(52, 24) + head + glow;
  } else if (pose === "sit") {     // sitting in the snow, board strapped on, looking up
    body = `<g transform="translate(0 76)">${board(-22, -55, 90, 250)}`
      + `<path d="M-48 20 C-60 52 -40 84 0 88 C40 84 60 52 48 20 Z" fill="url(#gPants)"/>`
      + torso + arm("M-40 -44 C-66 -24 -76 6 -72 30 L-58 32 C-58 8 -48 -12 -30 -26 Z") + mitt(-66, 34)
      + arm("M40 -44 C66 -24 76 6 72 30 L58 32 C58 8 48 -12 30 -26 Z") + mitt(66, 34) + head + glow + `</g>`;
  } else {                         // stand: board planted, resting an arm on it
    body = board(70, -40, -8) + legs + torso + armOnBoardR + armDownL + head + glow;
  }
  return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="10" cy="168" rx="120" ry="16" fill="#0b1a4a" opacity=".28"/>${body}</g>`;
}

// ---------------- original soft weather icons ----------------
const ICON_DEFS = `
  <radialGradient id="gSun" cx=".38" cy=".34" r=".75"><stop offset="0" stop-color="#ffe98a"/><stop offset=".6" stop-color="#ffcb3d"/><stop offset="1" stop-color="#f4a521"/></radialGradient>
  <radialGradient id="gMoon" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9d6ec"/></radialGradient>
  <linearGradient id="gCloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d3dcef"/></linearGradient>
  <linearGradient id="gCloudD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9eef8"/><stop offset="1" stop-color="#a9b6d2"/></linearGradient>
  <linearGradient id="gStorm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7cfe0"/><stop offset="1" stop-color="#7d8aa8"/></linearGradient>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#06103a" flood-opacity=".35"/></filter>`;
function iconKind(code, day) {
  code = Math.round(code ?? 0);
  if (code <= 1) return day ? "sun" : "moon";
  if (code === 2) return day ? "pcDay" : "pcNight";
  if (code === 3 || code === 45 || code === 48) return "cloud";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return day ? "snow" : "snowNight";
  if (code >= 95) return "storm";
  return "rain";
}
function icon(kind, size = 56) {
  const cloud = (x, y, s, g = "gCloud") => `<g transform="translate(${x} ${y}) scale(${s})" filter="url(#soft)">
      <path d="M8 30 a10 10 0 0 1 2-19.8 a13 13 0 0 1 24.5 3.2 a8.5 8.5 0 0 1 1.5 16.6 Z" fill="url(#${g})"/></g>`;
  const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gSun)" filter="url(#soft)"/>`;
  const moon = (x, y, r) => `<path d="M${x + r * .25} ${y - r} a${r} ${r} 0 1 0 ${r * .75} ${r * 1.55} a${r * .78} ${r * .78} 0 0 1 -${r * .75} -${r * 1.55} Z" fill="url(#gMoon)" filter="url(#soft)"/>`;
  const flakes = (x, y) => [[0, 0], [12, 6], [24, 0]].map(([dx, dy]) =>
    `<g transform="translate(${x + dx} ${y + dy})" stroke="#eaf3ff" stroke-width="2.2" stroke-linecap="round"><path d="M0-5V5M-4.3-2.5 4.3 2.5M-4.3 2.5 4.3-2.5"/></g>`).join("");
  const drops = (x, y) => [[0, 0], [12, 5], [24, 0]].map(([dx, dy]) =>
    `<path d="M${x + dx} ${y + dy} l-3 8" stroke="#8fc3ff" stroke-width="3" stroke-linecap="round"/>`).join("");
  const body = {
    sun: sun(28, 28, 17), moon: moon(26, 28, 17),
    pcDay: sun(22, 22, 14) + cloud(14, 18, .95), pcNight: moon(22, 22, 14) + cloud(14, 18, .95),
    cloud: cloud(6, 10, 1.15, "gCloudD"),
    snow: cloud(6, 4, 1.1, "gCloudD") + flakes(15, 44), snowNight: moon(18, 16, 11) + cloud(10, 8, 1, "gCloudD") + flakes(17, 46),
    rain: cloud(6, 4, 1.1, "gCloudD") + drops(17, 40),
    storm: cloud(6, 4, 1.1, "gStorm") + `<path d="M28 34 l-6 10 h6 l-4 9 11-13 h-6 l4-6Z" fill="#ffd34a"/>`,
  }[kind] || "";
  return `<svg width="${size}" height="${size}" viewBox="0 0 56 56">${body}</svg>`;
}
const UMB = `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9Z" fill="rgba(255,255,255,.8)"/><path d="M12 12v6.5a2 2 0 0 1-4 0" stroke="rgba(255,255,255,.8)" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
const FLAKE = `<svg width="22" height="22" viewBox="-12 -12 24 24" stroke="rgba(255,255,255,.9)" stroke-width="2.2" stroke-linecap="round"><path d="M0-9V9M-7.8-4.5 7.8 4.5M-7.8 4.5 7.8-4.5"/></svg>`;
const ROAD = `<svg width="34" height="34" viewBox="0 0 24 24"><path d="M9 3 5 21M15 3l4 18" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M12 5v2.5M12 10.5v3M12 16.5v3" stroke="#ffc24a" stroke-width="2" stroke-linecap="round"/></svg>`;
const CHECK = `<svg width="34" height="34" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#7ee08a" stroke-width="2"/><path d="M8 12.5l3 3 5-6" stroke="#7ee08a" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// small "directions" arrow after the drive time on resort pages (tap it to open Google Maps)
const DIRECTIONS = `<svg class="dir" viewBox="0 0 24 24"><path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 14.5v-3h5.5M12.5 9l2.5 2.5L12.5 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const PIN = `<svg viewBox="0 0 24 24"><path d="M12 22s7-7.2 7-12a7 7 0 0 0-14 0c0 4.8 7 12 7 12Z" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="10" r="2.6" fill="none" stroke="#fff" stroke-width="2"/></svg>`;

// ---------------- reading the data ----------------
const GREEN = "#7ee08a", AMBER = "#ffc24a", RED = "#ff7a6b", PLAIN = "#ffffff";
function driveColor(r) {
  const dr = r.driving?.data, th = D.thresholds;
  if (!dr || !dr.live_traffic) return PLAIN;
  const ratio = dr.normal_minutes ? dr.delay_minutes / dr.normal_minutes : 0;
  return ratio >= th.red ? RED : ratio >= th.amber ? AMBER : GREEN;
}
const roadFlag = r => ["closed", "chains"].includes(r.roads?.data?.status);
const unit = () => D.metric ? " cm" : '"';
const fmtSnow = v => v == null ? "—" : (v >= 10 || Number.isInteger(v) ? Math.round(v) : v.toFixed(1)) + unit();
const LEVEL = { closed: "Closure", chains: "Chain law", trucks: "Truck chain law", slick: "Slick roads", info: "Road info" };
function alertsFor(r) {
  return (r.roads?.data?.events || []).map(e => {
    const first = (e.text || "").split(/(?<=\.)\s|·/)[0].trim();
    return { level: e.level, msg: `${LEVEL[e.level] || "Road info"}${e.route ? " on " + e.route : ""}`, sub: first || e.text, resort: r.name };
  });
}
function tempPhrase(t) {
  if (t == null) return "";
  if (D.metric || t < 10) return `near ${t}°`;
  const dec = Math.floor(t / 10) * 10, r = t - dec;
  return `in the ${r <= 3 ? "low" : r <= 6 ? "mid" : "upper"} ${dec}s`;
}
// One-sentence outlook like a weather app's: what's happening, snow amounts, temperatures, wind.
function summary(w) {
  const det = w.detail, hrs = det?.hours || [];
  if (!hrs.length) return w.condition?.text || "";
  const next12 = hrs.slice(0, 12), snow12 = next12.reduce((a, h) => a + (h.snow || 0), 0);
  const isSnowCode = c => (c >= 71 && c <= 77) || c === 85 || c === 86;
  const hour = now().getHours(), evening = hour >= 15 || hour < 5;
  const parts = [];
  if (snow12 >= (D.metric ? 1 : .4)) {
    const heavy = next12.some(h => h.code === 75 || h.code === 86) ? "Heavy snow" : "Snow";
    let stop = -1;
    for (let i = 1; i < next12.length - 1; i++) if (!next12[i].snow && !next12[i + 1].snow && next12[i - 1].snow) { stop = i; break; }
    if (w.is_snowing && stop > 0) parts.push(`${heavy} tapering by ${hourLabel(next12[stop].time, D.clock_24h)}.`);
    else if (w.is_snowing) parts.push(`${heavy} continuing.`);
    else { const s = next12.findIndex(h => h.snow > 0 || isSnowCode(h.code)); parts.push(`${heavy} starting around ${hourLabel(next12[Math.max(0, s)].time, D.clock_24h)}.`); }
    parts.push(evening && w.snow_to_9am ? `${fmtSnow(w.snow_to_9am)} more by morning.` : `${fmtSnow(Math.round(snow12 * 10) / 10)} in the next 12 hours.`);
  } else {
    parts.push(`${w.condition?.text || "Quiet"}.`);
  }
  if (evening) parts.push(`Lows overnight ${tempPhrase(Math.min(...next12.map(h => h.temp)))}.`);
  else if (det.hi != null) parts.push(`Highs ${tempPhrase(det.hi)}.`);
  if (w.wind_gust >= (D.thresholds?.wind_gust || 40)) parts.push(`Gusts to ${w.wind_gust} ${D.metric ? "km/h" : "mph"}.`);
  return parts.join(" ");
}

// ---------------- layout ----------------
// Landscape: a 1080-tall design canvas scaled to the screen height (width follows the screen shape).
// Portrait: a 1080-wide design canvas scaled to the screen width; each page scrolls up and down.
let PORTRAIT = false, H = 1080;   // H = visible design height
function measure() {
  PORTRAIT = innerHeight > innerWidth;
  if (PORTRAIT) { S = innerWidth / 1080; W = 1080; H = Math.round(innerHeight / S); return; }
  S = innerHeight / 1080; W = Math.round(innerWidth / S); H = 1080;
  if (W < 1920) { S = innerWidth / 1920; W = 1920; }
}
function fit() {
  measure();
  document.body.classList.toggle("portrait", PORTRAIT);
  document.querySelectorAll(".stage").forEach(st => {
    st.style.width = W + "px";
    if (PORTRAIT) { st.style.transform = ""; st.style.zoom = S; st.style.height = (st.dataset.h || H) + "px"; }
    else { st.style.zoom = ""; st.style.height = "1080px"; st.style.transform = `translate(0, ${Math.max(0, (innerHeight - 1080 * S) / 2)}px) scale(${S})`; }
  });
}
function pageCount() { return 1 + (D?.resorts.length || 6); }
function currentPage() { return Math.round(pager.scrollLeft / innerWidth); }
function goTo(i) { pager.scrollTo({ left: i * innerWidth, behavior: "smooth" }); }

// ---------------- scenery ----------------
function rnd(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function ridge(seed, y0, amp, step, w) {
  const r = rnd(seed), pts = [];
  for (let x = -60; x <= w + 60; x += step) pts.push([x, y0 - amp * (0.5 + 0.5 * Math.sin(x / 260 + seed)) * (0.55 + r() * 0.45) - (r() < .18 ? amp * .5 * r() : 0)]);
  return pts;
}
const area = (pts, bottom = 1100) => `M${pts[0][0]} ${bottom} L` + pts.map(p => p.join(" ")).join(" L") + ` L${pts[pts.length - 1][0]} ${bottom} Z`;
const grad = (id, stops, vertical = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const MTN_DEFS = () => {
  const P = PALETTES[phase()];
  return `${grad("far", P.far)}${grad("mid", P.mid)}
    <filter id="haze"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="paint"><feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="3" seed="8"/><feDisplacementMap in="SourceGraphic" scale="14"/></filter>`;
};
const mountains = (w, yFar, yMid) =>
  `<g filter="url(#haze)" opacity=".85"><path d="${area(ridge(3, yFar, 170, 40, w), yMid + 400)}" fill="url(#far)"/></g>
   <g filter="url(#paint)"><path d="${area(ridge(11, yMid, 230, 34, w), yMid + 400)}" fill="url(#mid)"/></g>`;

// The fixed backdrop. Landscape: sky + mountains (pages slide over them).
// Portrait: just the sky, fading to a deep colour; each page carries its own mountains so they scroll with it.
function drawSky() {
  const P = PALETTES[phase()], r = rnd(42), w = W, h = H;
  const skyH = PORTRAIT ? 1300 : 1080, stops = PORTRAIT ? [...P.sky, P.deep] : P.sky;
  document.documentElement.style.setProperty("--card", P.card);
  document.body.style.background = P.deep;
  let s = `<defs>${MTN_DEFS()}
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="${skyH}" gradientUnits="userSpaceOnUse">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>
    <radialGradient id="glow" cx=".5" cy="${PORTRAIT ? .25 : .62}" r=".6"><stop offset="0" stop-color="${P.glow}" stop-opacity=".45"/><stop offset="1" stop-color="${P.glow}" stop-opacity="0"/></radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#0b1a4a" stop-opacity="0"/><stop offset="1" stop-color="#0b1a4a" stop-opacity=".55"/></linearGradient>
    <filter id="cloudblur"><feGaussianBlur stdDeviation="28"/></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .06 0"/></filter>
  </defs><rect width="${w}" height="${h}" fill="${P.deep}"/><rect width="${w}" height="${skyH}" fill="url(#sky)"/>`;
  s += `<rect width="${w}" height="${skyH}" fill="url(#glow)"/>`;
  if (P.stars) for (let i = 0; i < 260 * w / 1920; i++) {
    const y = r() * 560, o = (.25 + r() * .7 * (1 - y / 700)) * P.stars;
    s += `<circle cx="${(r() * w).toFixed(1)}" cy="${y.toFixed(1)}" r="${(r() * 1.6 + .4).toFixed(2)}" fill="#fff" opacity="${o.toFixed(2)}"/>`;
  }
  [[.16, 170, 380, 70], [.65, 120, 460, 80], [.88, 300, 340, 60], [.4, 330, 300, 50]].forEach(([fx, y, cw, ch]) =>
    s += `<ellipse cx="${fx * w}" cy="${y}" rx="${cw}" ry="${ch}" fill="#ffffff" opacity="${phase() === "day" ? .35 : .14}" filter="url(#cloudblur)"/>`);
  if (!PORTRAIT) s += mountains(w, 600, 720) + `<rect width="${w}" height="1080" fill="url(#fade)"/>`;
  s += `<rect width="${w}" height="${h}" filter="url(#grain)"/>`;
  skySVG.setAttribute("viewBox", `0 0 ${w} ${h}`);
  skySVG.innerHTML = s;
}

// Each page brings its own snowy hill with the rider on it, so they move with the page.
// In portrait the page also brings the mountain ranges, ending in a fade to the deep colour below.
function foreground(riderX, peakY, k, spread, height = 1080) {
  const P = PALETTES[phase()], pts = [], base = PORTRAIT ? height - 40 : 1000;
  for (let x = -60; x <= W + 60; x += 30) pts.push([x, base - (base - peakY) * Math.exp(-((x - riderX) ** 2) / (2 * spread ** 2)) + 8 * Math.sin(x / 47)]);
  const r = rnd(Math.round(riderX));
  let sparkle = "";
  for (let i = 0; i < 70; i++) { const x = riderX + (r() - .5) * spread * 3; const y = peakY + 20 + r() * (height - peakY);
    sparkle += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(r() * 1.4 + .4).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .5).toFixed(2)}"/>`; }
  const fade = PORTRAIT ? `<rect y="${height - 220}" width="${W}" height="220" fill="url(#deepfade)"/>` : "";
  return `<svg class="fg" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}"><defs>${ICON_DEFS}${grad("near", P.near)}${PORTRAIT ? MTN_DEFS() : ""}
      ${grad("gJacket", ["#1c2f6e", "#3a5bb0", "#8fb0ff"], false)}${grad("gPants", ["#151c3d", "#2c3970", "#6d83c8"], false)}${grad("gBoard", ["#c23b4a", "#ff6b5e", "#ffb199"], false)}
      <linearGradient id="deepfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.deep}" stop-opacity="0"/><stop offset="1" stop-color="${P.deep}"/></linearGradient>
      <filter id="paintF"><feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="3" seed="5"/><feDisplacementMap in="SourceGraphic" scale="12"/></filter></defs>
    ${PORTRAIT ? mountains(W, peakY - 200, peakY - 60) : ""}
    <g filter="url(#paintF)"><path d="${area(pts, height + 20)}" fill="url(#near)"/></g>${sparkle}${fade}
    ${rider(currentPose(), riderX, peakY - 168 * k - 4, k, P.rim)}</svg>`;
}

// ---------------- page pieces ----------------
function dotsHTML(on) { return `<div class="dots">${Array.from({ length: pageCount() }, (_, i) => `<i class="${i === on ? "on" : ""}"></i>`).join("")}</div>`; }
function whenHTML(top, right) {        // right = distance from the right edge: right-aligned beside something
  const t = now();
  const place = right == null ? `top:${top}px` : `top:${top}px; left:auto; right:${right}px; text-align:right`;
  return `<div class="when shadowed${right == null ? "" : " side"}" style="${place}"><div class="date">${t.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</div>
    <div class="time" data-clock>${hhmm(t, D.clock_24h)}</div></div>`;
}
// Drive time, or a nudge to turn location on (drive times always start from where the phone is)
function driveHTML(r, astClass, short) {
  const dr = r.driving?.data;
  if (!dr && D.origin && !D.origin.found)
    return `<span class="noloc">${D.origin.error ? (short ? "Location off" : "Turn on location for drive times") : (short ? "Locating…" : "Finding your location…")}</span>`;
  return `${fmtDrive(dr?.minutes)}${roadFlag(r) ? ` <span class="${astClass}" style="color:#ffc24a">*</span>` : ""}`;
}
// rotating road-alert bar on the overview (alerts for all resorts)
function ticker(x, y, w) {
  const all = [], seen = new Set();
  D.resorts.forEach(r => alertsFor(r).forEach(a => { if (!seen.has(a.sub)) { seen.add(a.sub); all.push(a); } }));
  const a = all.length ? all[tickerIndex % all.length] : null;
  return `<div class="card ticker" data-ticker style="top:${y}px; left:${x}px; width:${w}px">${a ? ROAD : CHECK}
      <span class="txt">${a ? `${esc(a.msg)} · ${esc(a.sub)}` : `No road alerts on the way to any resort`}</span>
      ${all.length > 1 ? `<span class="n muted">${tickerIndex % all.length + 1} of ${all.length}</span>` : ""}</div>`;
}
function miniCard(r, i, x, y, w, h) {
  const wx = r.weather?.data, det = wx?.detail;
  const temps = (det?.hours || []).filter((_, j) => j % 2 === 0).slice(0, 7).map(hh => hh.temp);
  const sw = w - 56;
  let spark = "";
  if (temps.length > 1) {
    const lo = Math.min(...temps), hi = Math.max(...temps), px = j => 8 + j * ((sw - 16) / (temps.length - 1)), py = v => 8 + (hi - v) / Math.max(1, hi - lo) * 34;
    spark = `<svg class="spark" width="${sw}" height="50" viewBox="0 0 ${sw} 50"><polyline points="${temps.map((v, j) => `${px(j)},${py(v)}`).join(" ")}" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="3"/>
      ${temps.map((v, j) => `<circle cx="${px(j)}" cy="${py(v)}" r="4.5" fill="#fff"/>`).join("")}</svg>`;
  }
  return `<div class="card mini" data-open="${i + 1}" style="left:${x}px; top:${y}px; width:${w}px; height:${h}px">
    <div class="name">${r.logo ? `<img src="${r.logo}" alt="">` : ""}${esc(r.short_name && r.name.length > 13 && w < 400 ? r.short_name : r.name)}</div>
    <div class="temp">${wx ? wx.temp + "°" : "—"}</div>
    <div class="drive" style="color:${driveColor(r)}">${driveHTML(r, "", true)}</div>
    <div class="snow">24hr snowfall ${fmtSnow(wx?.snow_past_24h)}</div>
    ${spark}
    <div class="hilo">${det?.hi != null ? `↑ ${det.hi}° / ↓ ${det.lo}°` : ""}</div></div>`;
}
function overview() {
  const n = D.resorts.length;
  if (PORTRAIT) {                                   // two columns of cards under the scene
    // Cards sit just above the corner buttons (bottom ~210 design px), on any phone height
    const rows = Math.ceil(n / 2), gap = 36, cw = 486, x0 = 36, BUTTONS = 210, TOP = 360;
    const ch = Math.max(330, Math.min(400, Math.floor((H - BUTTONS - TOP) / rows) - gap));
    const y0 = Math.max(TOP, H - BUTTONS - rows * (ch + gap) + gap);
    const peak = Math.max(TOP + 40, y0 - 50);
    let s = foreground(820, peak, .78, 230, y0 + 80) + dotsHTML(0) + ticker(36, 74, 1008);
    D.resorts.forEach((r, i) => s += miniCard(r, i, x0 + (i % 2) * (cw + gap), y0 + Math.floor(i / 2) * (ch + gap), cw, ch));
    const end = y0 + rows * (ch + gap);
    return { html: s + whenHTML(170), h: Math.max(H, end - gap + BUTTONS) };    // time + date under the alerts bar
  }
  const cw = 286, gap = 22, total = n * cw + (n - 1) * gap, x0 = Math.round((W - total) / 2);
  let s = foreground(W - 300, 470, .62, 260) + dotsHTML(0) + ticker(200, 62, W - 400);
  D.resorts.forEach((r, i) => s += miniCard(r, i, x0 + i * (cw + gap), 500, cw, 356));
  return { html: s + whenHTML(158), h: 1080 };                      // time + date under the alerts bar
}
function graph(temps, w, h) {
  const lo = Math.min(...temps), hi = Math.max(...temps), cw = w / temps.length;
  const pts = temps.map((t, i) => [cw * (i + .5), 56 + (hi - t) / Math.max(1, hi - lo) * (h - 72)]);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible">
    <path d="M${pts.map(p => p.join(" ")).join(" L")}" stroke="rgba(255,255,255,.55)" stroke-width="3.5" fill="none"/>
    ${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff"/><text x="${x}" y="${y - 22}" text-anchor="middle" font-size="34" font-weight="700" fill="#fff">${temps[i]}°</text>`).join("")}</svg>`;
}
// Where the resort-page cards go, for each layout
function cardBoxes() {
  // when: [top, right] — upright: top right across from the temperature; sideways: just left of the conditions card
  if (PORTRAIT) return { hourly: [36, 1000, 1008, 640], alert: [36, 1676, 1008, 260], week: [36, 1972, 1008, 864], when: [250, 70], h: 3050 };
  const x = W - 1100;
  return { hourly: [x, 50, 520, 600], alert: [x, 676, 520, 236], week: [W - 550, 50, 500, 852], when: [250, W - x + 40], h: 1080 };
}
function hourlyCard(r, [x, y, w, h]) {
  const wx = r.weather?.data, hrs = (wx?.detail?.hours || []).slice(0, 6);
  return `<div class="card" data-hcard style="left:${x}px; top:${y}px; width:${w}px; height:${h}px">
    <div class="summary">${wx ? esc(summary(wx)) : "Waiting for the forecast…"}</div><div class="rule"></div>
    <div class="hours" data-hours>${hrs.map(hh => `<div><div class="t">${hourLabel(hh.time, D.clock_24h)}</div>
        <div class="ic">${icon(iconKind(hh.code, hh.day), 62)}</div>
        <div class="p">${hourMode === "pop" ? UMB + hh.pop + "%" : FLAKE + fmtSnow(hh.snow)}</div></div>`).join("")}</div>
    <div class="graph">${hrs.length ? graph(hrs.map(hh => hh.temp), w - 52, 120) : ""}</div>
    <div class="chip" data-hours>${hourMode === "pop" ? FLAKE + " Show snowfall" : UMB + " Show chance of precip"}</div></div>`;
}
// driving alerts (replaces the weather app's flu-outlook card)
function alertCard(r, [x, y, w, h]) {
  const alerts = alertsFor(r), ai = alerts.length ? (alertIndex[r.name] || 0) % alerts.length : 0, a = alerts[ai];
  return `<div class="card alert" data-alert="${esc(r.name)}" style="left:${x}px; top:${y}px; width:${w}px; height:${h}px">
    <div class="head">${a ? ROAD : CHECK}${a ? "Driving alert" : "Roads"}</div>
    <div class="msg">${a ? esc(a.msg) : "No road alerts"}</div>
    <div class="sub">${a ? esc(a.sub) : `Nothing reported between you and ${esc(r.name)}`}</div>
    ${alerts.length > 1 ? `<div class="adots">${alerts.map((_, j) => `<i class="${j === ai ? "on" : ""}"></i>`).join("")}</div>` : ""}</div>`;
}
// days from today (0 = today) for a forecast date like "2026-12-17"
const dayOffset = iso => {
  const t = now(), a = new Date(t.getFullYear(), t.getMonth(), t.getDate()), [y, m, d] = iso.split("-").map(Number);
  return Math.round((new Date(y, m - 1, d) - a) / 864e5);
};
function weekCard(r, [x, y, w, h]) {
  const days = r.weather?.data?.detail?.days || [];
  const ri = D.resorts.indexOf(r);
  // tap a day (not Yesterday) -> that day on weather.com's 10-day forecast
  return `<div class="card week" style="left:${x}px; top:${y}px; width:${w}px; height:${h}px">
    ${days.map(dy => `<div class="row${dy.yesterday ? " y" : ""}"${dy.yesterday ? "" : ` data-day="${dayOffset(dy.date)}" data-resort="${ri}"`}><div class="d">${dy.yesterday ? "Yesterday" : dy.today ? "Today" : dayLabel(dy.date)}</div>
      <div class="p">${dy.yesterday ? "" : UMB + dy.pop + "%"}</div>
      <div>${dy.yesterday ? "" : icon(iconKind(dy.day_code, 1), 50)}</div><div>${dy.yesterday ? "" : icon(iconKind(dy.night_code, 0), 50)}</div>
      <div class="hl">${dy.hi}°&nbsp;&nbsp;${dy.lo}°</div></div>`).join("")}</div>`;
}
function resortPage(r, i) {
  const wx = r.weather?.data, det = wx?.detail, B = cardBoxes();
  // portrait: hero over its own scene at the top, rider to the right of the text; landscape: rider under the text
  let s = PORTRAIT ? foreground(830, 900, 1.05, 220, 1000) : foreground(470, 948, 1, 330);
  s += dotsHTML(i) + `<div class="hero shadowed" style="left:${PORTRAIT ? 70 : 110}px; top:${PORTRAIT ? 110 : 70}px">
    <div class="name" data-home>${r.logo ? `<img src="${r.logo}" alt="">` : PIN}${esc(r.name)}</div>
    <div class="temp">${wx ? wx.temp + "°" : "—"}</div>
    <div class="drive" data-directions="${i - 1}" style="color:${driveColor(r)}">${driveHTML(r, "ast")}${DIRECTIONS}</div>
    <div class="snow24">24hr snowfall ${fmtSnow(wx?.snow_past_24h)}</div>
    <div class="hilo">${det?.hi != null ? `↑ ${det.hi}° / ↓ ${det.lo}°` : ""}</div>
    <div class="feels">${det?.feels != null ? `Feels like ${det.feels}°` : ""}</div></div>`;
  s += hourlyCard(r, B.hourly) + alertCard(r, B.alert) + weekCard(r, B.week);
  return { html: s + whenHTML(B.when[0], B.when[1]), h: B.h };
}

// ---------------- render + interaction ----------------
function render() {
  if (!D) return;
  const page = currentPage();
  measure();                                   // the layout depends on the screen's shape
  if (!built || pager.children.length !== pageCount()) {
    pager.innerHTML = Array.from({ length: pageCount() }, () => `<section class="page"><div class="stage"></div></section>`).join("");
    built = true;
  }
  const stages = pager.querySelectorAll(".stage");
  const fill = (st, { html, h }) => { st.innerHTML = html; st.dataset.h = h; };
  fill(stages[0], overview());
  D.resorts.forEach((r, i) => fill(stages[i + 1], resortPage(r, i + 1)));
  fit();
  drawSky();
  pager.scrollLeft = page * innerWidth;
}
pager.addEventListener("click", e => {
  const t = e.target.closest("[data-open],[data-home],[data-hours],[data-alert],[data-ticker],[data-directions],[data-day]");
  if (!t) return;
  if (t.dataset.directions) openDirections(D.resorts[+t.dataset.directions]);   // drive time -> Google Maps
  else if (t.dataset.day) openDayForecast(D.resorts[+t.dataset.resort], +t.dataset.day);   // a day -> weather.com
  else if (t.dataset.open) goTo(+t.dataset.open);                       // overview card -> its resort page
  else if (t.hasAttribute("data-home")) goTo(0);                   // resort name -> back to the overview
  else if (t.hasAttribute("data-hours")) { hourMode = hourMode === "pop" ? "snow" : "pop"; refreshCards(true, false); }
  else if (t.dataset.alert) { alertIndex[t.dataset.alert] = (alertIndex[t.dataset.alert] || 0) + 1; refreshCards(false, true); }
  else if (t.hasAttribute("data-ticker")) { tickerIndex++; refreshCards(false, true); }
});
// Google Maps driving directions to the resort, starting from wherever the phone is.
// Asks first (it leaves the app). The app hands Google links to the phone, so this opens the
// Google Maps app (or the browser if Maps isn't installed).
// Ask before leaving the app for another app or website.
function confirmLeave(title, message, goLabel, url) {
  const box = document.getElementById("leaveConfirm");
  box.querySelector("h2").textContent = title;
  box.querySelector(".msg").textContent = message;
  box.querySelector(".go").textContent = goLabel;
  box.dataset.url = url;
  box.hidden = false;
}
document.getElementById("leaveConfirm").addEventListener("click", e => {
  const box = e.currentTarget;
  if (e.target.closest(".go")) { box.hidden = true; window.__lastLeave = box.dataset.url; location.href = box.dataset.url; }
  else if (e.target.closest(".cancel") || e.target === box) box.hidden = true;   // Cancel, or tap outside the box
});
// Google Maps driving directions to the resort, starting from wherever the phone is.
function openDirections(r) {
  if (!r) return;
  confirmLeave("Open Google Maps?", `Get driving directions to ${r.name}? This will leave Mountain Glass.`, "Open Maps",
    `https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lon}&travelmode=driving`);
}
// weather.com's 10-day forecast for the resort, opened at the tapped day.
// weather.com takes coordinates in place of its own location ID (5 decimals, or it may not find the spot),
// and #detailIndexN expands the day N days after today.
function openDayForecast(r, offset) {
  if (!r || offset < 0) return;
  const t = now(); t.setDate(t.getDate() + offset);
  const day = offset === 0 ? "today" : t.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });
  confirmLeave("Open weather.com?", `See ${day}'s forecast for ${r.name} on weather.com? This will leave Mountain Glass.`, "Open weather.com",
    `https://weather.com/weather/tenday/l/${(+r.lat).toFixed(5)},${(+r.lon).toFixed(5)}#detailIndex${offset}`);
}
// Redraw just the hourly cards (after the snowfall toggle) or the alert cards (as they rotate)
function refreshCards(hours, alerts) {
  if (!D || !built) return;
  const B = cardBoxes();
  D.resorts.forEach((r, i) => {
    const st = pager.querySelectorAll(".stage")[i + 1];
    if (hours) st.querySelector("[data-hcard]").outerHTML = hourlyCard(r, B.hourly);
    if (alerts) st.querySelector("[data-alert]").outerHTML = alertCard(r, B.alert);
  });
  if (alerts) {
    const el = pager.querySelector("[data-ticker]");
    el.outerHTML = PORTRAIT ? ticker(36, 74, 1008) : ticker(200, 62, W - 400);
  }
}
// alerts rotate by themselves too
setInterval(() => { tickerIndex++; D?.resorts.forEach(r => alertIndex[r.name] = (alertIndex[r.name] || 0) + 1); refreshCards(false, true); }, 8000);
setInterval(() => document.querySelectorAll("[data-clock]").forEach(el => el.textContent = hhmm(now(), D?.clock_24h)), 15e3);
let lastPhasePose = "";
setInterval(() => { const k = phase() + currentPose(); if (k !== lastPhasePose) { lastPhasePose = k; render(); } }, 60e3);
// Turning the phone redraws the layout (the phone's own auto-rotate setting decides whether it turns)
let lastShape = "";
function reshape() {
  const shape = `${innerWidth}x${innerHeight}`;
  if (shape === lastShape) return;
  lastShape = shape; render();
}
addEventListener("resize", () => setTimeout(reshape, 60));
addEventListener("orientationchange", () => setTimeout(reshape, 200));

// ---------------- falling snow over the page you're looking at ----------------
let flakes = [];
function snowAmount() {
  if (!D) return 0;
  const p = currentPage();
  if (p === 0) return Math.max(0, ...D.resorts.map(r => r.weather?.data?.is_snowing ? (r.weather.data.snow_intensity || 1) : 0)) * .6;
  const w = D.resorts[p - 1]?.weather?.data;
  return w?.is_snowing ? (w.snow_intensity || 1) : 0;
}
function snowLoop() {
  const cw = snowCanvas.width = innerWidth * devicePixelRatio, ch = snowCanvas.height = innerHeight * devicePixelRatio;
  const want = Math.round(55 * snowAmount());
  while (flakes.length < want) flakes.push({ x: Math.random() * cw, y: Math.random() * ch, r: (1 + Math.random() * 2.4) * devicePixelRatio, v: .6 + Math.random() * 1.2, d: Math.random() * 6 });
  flakes.length = Math.min(flakes.length, want);
  snowCtx.clearRect(0, 0, cw, ch);
  snowCtx.fillStyle = "rgba(255,255,255,.8)";
  const t = performance.now() / 1000;
  flakes.forEach(f => {
    f.y += f.v * devicePixelRatio; f.x += Math.sin(t + f.d) * .4 * devicePixelRatio;
    if (f.y > ch) { f.y = -5; f.x = Math.random() * cw; }
    snowCtx.beginPath(); snowCtx.arc(f.x, f.y, f.r, 0, 7); snowCtx.fill();
  });
  setTimeout(() => requestAnimationFrame(snowLoop), 33);
}

// ---------------- data ----------------
function load() {
  try { D = DataService.getData(); render(); showUpdated(); } catch (e) { console.error(e); }
}
// refresh button (bottom-right) and "updated" time
const refreshBtn = document.getElementById("refreshBtn"), updatedEl = document.getElementById("updated");
let busy = false;
refreshBtn.addEventListener("click", async () => {
  if (busy) return;
  busy = true; refreshBtn.classList.add("busy");
  try { await DataService.refreshNow(); } finally { busy = false; refreshBtn.classList.remove("busy"); }
});
function showUpdated() {
  const t = Math.max(0, ...D.resorts.flatMap(r => [r.weather?.updated, r.driving?.updated]).filter(Boolean));
  updatedEl.textContent = t ? "updated " + new Date(t * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: !D.clock_24h }) : "";
}
DataService.onChange(load);
DataService.start();
lastShape = `${innerWidth}x${innerHeight}`;
load();
snowLoop();
const startPage = +params.get("page") || 0;      // ?page=2 opens a resort page (testing)
if (startPage) setTimeout(() => { pager.scrollLeft = startPage * innerWidth; }, 50);

// First-run welcome screen: helps get the two free API keys (TomTom + CDOT) into the app.
// It shows when the app has no keys and the welcome hasn't been finished or skipped yet.
// Keys can't be pulled from the websites automatically (that would mean typing your passwords into
// this app), so instead: copy the key on the website, come back, and the app fills it in from the
// clipboard (or tap Paste). Each key is checked against its service before saving.
"use strict";

window.KeyTools = (function () {
  const PATTERN = {
    tomtom: /^[A-Za-z0-9]{32}$/,                                   // e.g. 32 letters/numbers
    cotrip: /^[A-Z0-9]{5,10}(?:-[A-Z0-9]{5,10}){2,5}$/i,            // e.g. XXXXXXX-XXXXXXX-XXXXXXX-XXXXXXX
  };
  const looksLike = (kind, s) => PATTERN[kind].test((s || "").trim());

  async function readClipboard() {
    try {
      const plugin = window.Capacitor?.Plugins?.Clipboard;          // @capacitor/clipboard (in the Android app)
      if (plugin) { const r = await plugin.read(); return (r && r.value || "").trim(); }
      if (navigator.clipboard?.readText) return (await navigator.clipboard.readText()).trim();
    } catch (e) { /* clipboard not available */ }
    return "";
  }

  // Ask the service whether the key works. "ok" | "bad" | "offline"
  async function test(kind, key) {
    key = (key || "").trim();
    if (!key) return "bad";
    const url = kind === "tomtom"
      ? `https://api.tomtom.com/routing/1/calculateRoute/39.7392,-104.9903:39.6050,-105.9437/json?key=${encodeURIComponent(key)}`
      : `https://data.cotrip.org/api/v1/incidents?apiKey=${encodeURIComponent(key)}`;
    try {
      const res = await fetch(url);
      if (res.ok) return "ok";
      return res.status === 401 || res.status === 403 || res.status === 400 ? "bad" : "offline";
    } catch (e) { return "offline"; }
  }
  const SITES = { tomtom: "https://my.tomtom.com", cotrip: "https://manage-api.cotrip.org/login" };
  const STATUS = { checking: "Checking…", ok: "✓ Key works", bad: "✗ Not accepted. Check the key and try again.", offline: "Couldn't check it right now (no connection?)" };
  return { looksLike, readClipboard, test, SITES, STATUS };
})();

(function () {
  const DONE = "mountain-glass-welcome-done";
  const el = document.getElementById("welcome");
  const keys = DataService.keys();
  let done = false;
  try { done = localStorage.getItem(DONE) === "1"; } catch (e) { /* storage blocked */ }
  if (done || (keys.tomtom && keys.cotrip)) return;                 // already set up

  const field = kind => el.querySelector(`[name=${kind}]`);
  const status = (kind, s) => {
    const out = el.querySelector(`[data-status=${kind}]`);
    out.textContent = KeyTools.STATUS[s] || s || "";
    out.className = "st " + (s || "");
  };
  field("tomtom").value = keys.tomtom; field("cotrip").value = keys.cotrip;
  el.hidden = false;

  async function check(kind) {
    const v = field(kind).value.trim();
    if (!v) { status(kind, ""); return; }
    status(kind, "checking");
    status(kind, await KeyTools.test(kind, v));
  }
  function fill(kind, value, note) {
    field(kind).value = value;
    status(kind, note);
    check(kind);
  }

  // Coming back from the website: if a key is on the clipboard, put it in the right box
  async function fromClipboard() {
    if (el.hidden) return;
    const v = await KeyTools.readClipboard();
    for (const kind of ["tomtom", "cotrip"])
      if (KeyTools.looksLike(kind, v) && field(kind).value.trim() !== v) { fill(kind, v, "Filled in from your clipboard"); return; }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(fromClipboard, 300); });

  el.addEventListener("click", async e => {
    const t = e.target.closest("[data-site],[data-paste],.save,.skip");
    if (!t) return;
    if (t.dataset.site) location.href = KeyTools.SITES[t.dataset.site];                 // opens in the browser
    else if (t.dataset.paste) {
      const v = await KeyTools.readClipboard();
      if (v) fill(t.dataset.paste, v, ""); else { field(t.dataset.paste).focus(); status(t.dataset.paste, "Nothing to paste. Copy the key first, or long-press the box to paste."); }
    }
    else if (t.classList.contains("skip")) {
      try { localStorage.setItem(DONE, "1"); } catch (err) { /* shows again next time */ }
      el.hidden = true;
    }
    else if (t.classList.contains("save")) {
      try { localStorage.setItem(DONE, "1"); } catch (err) { /* fine */ }
      DataService.saveKeys({ tomtom: field("tomtom").value, cotrip: field("cotrip").value });   // saves and restarts the app
    }
  });
  for (const kind of ["tomtom", "cotrip"]) field(kind).addEventListener("change", () => check(kind));
})();

// Menu (bottom-left button): Mountains (pick up to 6 resorts) and API keys.
// Tap the button to open the menu, tap it again to close; picking an item closes it.
"use strict";
(function () {
  const $ = id => document.getElementById(id);
  const btn = $("menuBtn"), menu = $("menu");
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  function setMenu(open) { menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); }
  btn.addEventListener("click", () => setMenu(menu.hidden));
  menu.addEventListener("click", e => {
    const item = e.target.closest("[data-panel]");
    if (!item) return;
    setMenu(false);
    item.dataset.panel === "mountains" ? openMountains() : openKeys();
  });

  // ---------------- Mountains ----------------
  const P = window.RESORT_PICKS;
  let picks = [], tab = "EPIC";
  const sheet = $("mountainsPanel");
  function openMountains() {
    picks = P.picked.slice();
    tab = P.all[picks[0]]?.pass || "EPIC";
    drawMountains();
    sheet.hidden = false;
  }
  function drawMountains() {
    const full = picks.length >= P.MAX;
    const regions = window.CATALOG[tab];
    sheet.querySelector(".count").textContent = `${picks.length} of ${P.MAX} picked`;
    sheet.querySelector(".chips").innerHTML = picks.map(n =>
      `<button class="pickchip" data-remove="${esc(n)}">${esc(P.all[n].label || n)}<span aria-label="remove">✕</span></button>`).join("")
      || `<span class="hint">Pick at least one mountain</span>`;
    sheet.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
    sheet.querySelector(".list").innerHTML = Object.entries(regions).map(([region, list]) => `
      <h3>${esc(region)}</h3>
      <div class="grid">${list.map(r => {
        const on = picks.includes(r.name), off = !on && full;
        // plain buttons (not hidden checkboxes): focusing a hidden checkbox made the browser scroll the whole panel
        return `<button type="button" class="pick${on ? " on" : ""}${off ? " off" : ""}" data-name="${esc(r.name)}"
          role="checkbox" aria-checked="${on}" ${off ? "disabled" : ""}><i class="box"></i><span>${esc(r.label || r.name)}<small>${esc(r.state)}</small></span></button>`;
      }).join("")}</div>`).join("");
    sheet.querySelector(".done").disabled = !picks.length;
    sheet.querySelector(".full").hidden = !full;
  }
  sheet.addEventListener("click", e => {
    const t = e.target.closest("[data-name],[data-tab],[data-remove],.done,.cancel");
    if (!t || t.disabled) return;
    if (t.dataset.name) {                      // tap a resort: pick it, or unpick it
      const n = t.dataset.name;
      if (picks.includes(n)) picks = picks.filter(x => x !== n);
      else if (picks.length < P.MAX) picks.push(n);
      const list = sheet.querySelector(".list"), top = list.scrollTop;
      drawMountains();
      list.scrollTop = top;                    // stay where you were in the list
    }
    else if (t.dataset.tab) { tab = t.dataset.tab; drawMountains(); sheet.querySelector(".list").scrollTop = 0; }
    else if (t.dataset.remove) { picks = picks.filter(x => x !== t.dataset.remove); drawMountains(); }
    else if (t.classList.contains("cancel")) sheet.hidden = true;
    else if (t.classList.contains("done")) {
      if (picks.join("|") === P.picked.join("|")) { sheet.hidden = true; return; }
      P.save(picks);                       // saves and restarts the app with the new mountains
    }
  });

  // Safety net: the panels themselves never scroll (only the list inside them does).
  // If anything nudges one (like the phone scrolling a focused item into view), put it straight back.
  document.querySelectorAll(".sheet").forEach(el => el.addEventListener("scroll", () => { el.scrollTop = 0; el.scrollLeft = 0; }));

  // ---------------- API keys ----------------
  const keys = $("keysPanel");
  function openKeys() {
    const cur = DataService.keys(), def = DataService.defaultKeys(), st = DataService.status();
    keys.querySelector("[name=tomtom]").value = cur.tomtom;
    keys.querySelector("[name=cotrip]").value = cur.cotrip;
    const line = (name, k) => {
      const s = st[k];
      const which = cur[name] === def[name] ? "Using the built-in key" : "Using your key";
      return `${which}${s ? ` · ${s.ok ? "working" : "problem: " + s.msg}` : ""}`;
    };
    keys.querySelector("[data-status=tomtom]").textContent = line("tomtom", "driving");
    keys.querySelector("[data-status=cotrip]").textContent = line("cotrip", "roads");
    keys.hidden = false;
  }
  async function checkKey(kind) {
    const out = keys.querySelector(`[data-status=${kind}]`), v = keys.querySelector(`[name=${kind}]`).value;
    if (!v.trim()) { out.textContent = "No key: " + (kind === "tomtom" ? "drive times without traffic" : "road alerts off"); return; }
    out.textContent = KeyTools.STATUS.checking;
    out.textContent = KeyTools.STATUS[await KeyTools.test(kind, v)];
  }
  ["tomtom", "cotrip"].forEach(k => keys.querySelector(`[name=${k}]`).addEventListener("change", () => checkKey(k)));
  // Back from the website with a key copied? Fill it in.
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible" || keys.hidden) return;
    const v = await KeyTools.readClipboard();
    for (const k of ["tomtom", "cotrip"]) {
      const input = keys.querySelector(`[name=${k}]`);
      if (KeyTools.looksLike(k, v) && input.value.trim() !== v) { input.value = v; checkKey(k); return; }
    }
  });
  keys.addEventListener("click", async e => {
    const t = e.target.closest("[data-default],[data-site],[data-paste],.save,.cancel");
    if (!t) return;
    e.preventDefault();                          // (buttons sit inside <label>s)
    if (t.dataset.site) location.href = KeyTools.SITES[t.dataset.site];
    else if (t.dataset.paste) {
      const v = await KeyTools.readClipboard();
      if (v) { keys.querySelector(`[name=${t.dataset.paste}]`).value = v; checkKey(t.dataset.paste); }
      else keys.querySelector(`[name=${t.dataset.paste}]`).focus();
    }
    else if (t.dataset.default) { keys.querySelector(`[name=${t.dataset.default}]`).value = DataService.defaultKeys()[t.dataset.default]; checkKey(t.dataset.default); }
    else if (t.classList.contains("cancel")) keys.hidden = true;
    else DataService.saveKeys({ tomtom: keys.querySelector("[name=tomtom]").value, cotrip: keys.querySelector("[name=cotrip]").value });
  });
})();

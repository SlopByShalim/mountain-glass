// Sends the home-screen widget its data whenever the app refreshes. It also sends what the widget
// needs to refresh by itself (tap its right third): the resorts' positions and highways, the API keys,
// your last known position, and a picture of every weather icon.
// The widget is native Android, so it can't run this app's code or read its SVG icons:
// we turn each resort's weather icon and logo into small PNG images here and send those along.
"use strict";
(function () {
  const bridge = () => window.Capacitor?.Plugins?.WidgetBridge;   // only exists inside the Android app
  const cache = {};                                              // url/svg -> PNG data URL

  function toPNG(src, size) {
    if (cache[src]) return Promise.resolve(cache[src]);
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = c.height = size;
          const g = c.getContext("2d");
          const k = Math.min(size / (img.naturalWidth || size), size / (img.naturalHeight || size));
          const w = (img.naturalWidth || size) * k, h = (img.naturalHeight || size) * k;
          g.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
          resolve(cache[src] = c.toDataURL("image/png"));
        } catch (e) { resolve(""); }
      };
      img.onerror = () => resolve("");
      img.src = src;
    });
  }
  // the app's weather icons are SVG that use shared colour definitions; make each one stand alone
  function iconSrc(kind) {
    const svg = icon(kind, 144).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" `)
      .replace(/(<svg[^>]*>)/, `$1<defs>${ICON_DEFS}</defs>`);
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  const KINDS = ["sun", "moon", "pcDay", "pcNight", "cloud", "snow", "snowNight", "rain", "storm"];
  let last = "";
  async function send() {
    const b = bridge();
    if (!b || !D) return;
    const resorts = await Promise.all(D.resorts.map(async (r, i) => {
      const w = r.weather?.data, det = w?.detail, now0 = det?.hours?.[0], c = CONFIG.resorts[i] || {};
      const dr = r.driving?.data, a = alertsFor(r)[0];
      const noLoc = !dr && D.origin && !D.origin.found;
      return {
        name: r.name,
        temp: w ? `${w.temp}°` : "--",
        drive: noLoc ? "Location off" : fmtDrive(dr?.minutes) + (roadFlag(r) ? " *" : ""),
        driveBase: noLoc ? "Location off" : fmtDrive(dr?.minutes), flag: roadFlag(r),
        driveColor: noLoc ? "#FFC24A" : driveColor(r),
        alert: a ? `${a.msg} · ${a.sub}` : "No road alerts",
        icon: now0 ? await toPNG(iconSrc(iconKind(now0.code, now0.day)), 120) : "",
        logo: r.logo ? await toPNG(r.logo, 64) : "",
        lat: c.lat, lon: c.lon, elevation_ft: c.elevation_ft || 0, roads: c.roads || [],
      };
    }));
    const icons = {};
    for (const k of KINDS) icons[k] = await toPNG(iconSrc(k), 120);
    const config = {
      metric: !!D.metric, keys: DataService.keys(), thresholds: D.thresholds,
      origin: D.origin?.found ? { lat: D.origin.lat, lon: D.origin.lon } : null, icons,
    };
    const data = JSON.stringify({ updated: Date.now(), resorts, config });
    if (data === last) return;
    last = data;
    try { await b.save({ data }); } catch (e) { console.error("widget", e); }
  }
  window.updateWidget = send;
  DataService.onChange(() => setTimeout(send, 500));
  setTimeout(send, 1500);
})();

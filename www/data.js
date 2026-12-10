// Mountain Report — all data fetching, done on the device (Android app and web app share this file).
// This replaces the Python server from the Raspberry Pi version (weather.py, driving.py, roads.py, app.py).
// In the Android app, Capacitor sends requests natively, so services that block browsers (CDOT) still work.
// In the web app, a service that blocks browser requests is detected and switched off instead of failing.

const DataService = (() => {
  const C = window.CONFIG;
  const METRIC = C.display.units === "metric";
  // Keys typed into the in-app settings (stored only on this device) override config.js
  const KEY_STORE = "mountain-report-keys";
  let savedKeys = {};
  try { savedKeys = JSON.parse(localStorage.getItem(KEY_STORE) || "{}"); } catch (e) { /* none saved */ }
  const KEYS = { ...(C.api_keys || {}) };
  for (const k in savedKeys) if (savedKeys[k] !== undefined && savedKeys[k] !== null) KEYS[k] = savedKeys[k];
  const status = {};             // per data source: { ok, msg, time } — shown in settings
  let roadsBlocked = false, tomtomBlocked = false;
  // A fetch that fails with a TypeError while the device is online usually means the service
  // doesn't allow requests from web pages (CORS).
  const looksBlocked = e => e instanceof TypeError && navigator.onLine;
  const CACHE_KEY = "mountain-report-cache-v1";
  const listeners = [];

  // cache[resort][section] = { data, updated (epoch s), error }
  const cache = {};
  C.resorts.forEach(r => cache[r.name] = {});
  let home = { data: null, error: null };
  const logos = {};

  // Show the last good data immediately when the app opens (even offline)
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (saved) {
      for (const name in saved.cache || {}) if (cache[name]) cache[name] = saved.cache[name];
      if (saved.home) home = saved.home;
    }
  } catch (e) { /* no cache yet */ }

  function persist() {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ cache, home })); } catch (e) { /* storage full or blocked */ }
  }
  function notify() { listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); }

  function store(name, section, data, error) {
    const entry = cache[name][section] || (cache[name][section] = { data: null, updated: null, error: null });
    if (error == null) Object.assign(entry, { data, updated: Date.now() / 1000, error: null });
    else entry.error = String(error);          // keep old data, just flag the problem
  }

  async function getJSON(url, headers) {
    const res = await fetch(url, { headers: headers || {} });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  // ---------------- weather (Open-Meteo, free, no key) ----------------
  const WMO = {
    0: ["Clear", 0], 1: ["Mostly clear", 1], 2: ["Partly cloudy", 2], 3: ["Cloudy", 3], 45: ["Fog", 2.5], 48: ["Freezing fog", 2.6],
    51: ["Light drizzle", 6], 53: ["Drizzle", 7], 55: ["Heavy drizzle", 8], 56: ["Freezing drizzle", 9], 57: ["Freezing drizzle", 10],
    61: ["Light rain", 11], 63: ["Rain", 12], 65: ["Heavy rain", 13], 66: ["Freezing rain", 14], 67: ["Freezing rain", 15],
    71: ["Light snow", 16], 73: ["Snow", 17], 75: ["Heavy snow", 18], 77: ["Snow grains", 16], 80: ["Rain showers", 11],
    81: ["Rain showers", 12], 82: ["Heavy showers", 13], 85: ["Snow showers", 17], 86: ["Heavy snow showers", 18],
    95: ["Thunderstorm", 19], 96: ["Thunderstorm + hail", 20], 99: ["Thunderstorm + hail", 20],
  };
  const ICONS = { 0: "☀️", 1: "🌤️", 2: "⛅", 3: "☁️", 45: "🌫️", 48: "🌫️", 51: "🌦️", 53: "🌦️", 55: "🌧️", 56: "🌧️", 57: "🌧️",
    61: "🌦️", 63: "🌧️", 65: "🌧️", 66: "🌧️", 67: "🌧️", 71: "🌨️", 73: "🌨️", 75: "❄️", 77: "🌨️", 80: "🌦️", 81: "🌧️", 82: "🌧️",
    85: "🌨️", 86: "❄️", 95: "⛈️", 96: "⛈️", 99: "⛈️" };
  const describe = c => { c = Math.round(c); const w = WMO[c] || ["Unknown", -1]; return { text: w[0], icon: ICONS[c] || "❔", rank: w[1] }; };
  const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const SNOW_CODES = { 71: 1, 77: 1, 85: 1, 73: 2, 75: 3, 86: 3 };
  const toSnow = cm => METRIC ? Math.round(cm * 10) / 10 : Math.round(cm / 2.54 * 10) / 10;
  const localTime = s => new Date(s);       // Open-Meteo returns local times without a zone

  async function fetchWeather(place) {
    const p = new URLSearchParams({
      latitude: place.weather_lat ?? place.lat, longitude: place.weather_lon ?? place.lon,
      current: "temperature_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
      hourly: "temperature_2m,weather_code,snowfall,snow_depth,precipitation_probability,is_day",
      daily: "sunrise,sunset,weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      past_days: 1, forecast_days: 8, timezone: "auto",
      temperature_unit: METRIC ? "celsius" : "fahrenheit", wind_speed_unit: METRIC ? "kmh" : "mph",
    });
    if (place.elevation_ft) p.set("elevation", Math.round(place.elevation_ft * 0.3048));
    const d = await getJSON("https://api.open-meteo.com/v1/forecast?" + p);
    const cur = d.current, hr = d.hourly, now = localTime(cur.time);
    const sumSnow = (from, to) => hr.time.reduce((a, t, i) => {
      const ts = localTime(t);
      return ts >= from && ts < to ? a + (hr.snowfall[i] || 0) : a;
    }, 0);
    const H = 3600e3;
    const next9 = new Date(now); next9.setHours(9, 0, 0, 0);
    if (next9 <= now) next9.setDate(next9.getDate() + 1);
    const last12 = sumSnow(new Date(now - 12 * H), new Date(+now + 60e3));
    const to9 = sumSnow(new Date(+now + 60e3), next9);
    const past24 = sumSnow(new Date(now - 24 * H), new Date(+now + 60e3));
    let sunrise = null, sunset = null;
    const today = cur.time.slice(0, 10);
    (d.daily?.time || []).forEach((day, i) => { if (day === today) { sunrise = d.daily.sunrise[i]; sunset = d.daily.sunset[i]; } });
    const code = Math.round(cur.weather_code);
    // two outlook windows (next 24 h, the day after) and the model snow depth now — used by the classic cards
    const summary = (from, to) => {
      const idx = hr.time.map((t, i) => [localTime(t), i]).filter(([ts]) => ts >= from && ts < to).map(([, i]) => i);
      if (!idx.length) return null;
      const temps = idx.map(i => hr.temperature_2m[i]).filter(v => v != null);
      const codes = idx.map(i => hr.weather_code[i]).filter(v => v != null);
      const worst = codes.length ? codes.reduce((a, b) => describe(b).rank > describe(a).rank ? b : a) : null;
      return { high: temps.length ? Math.round(Math.max(...temps)) : null, low: temps.length ? Math.round(Math.min(...temps)) : null,
               condition: describe(worst), snow: toSnow(idx.reduce((a, i) => a + (hr.snowfall[i] || 0), 0)) };
    };
    const hourNow = cur.time.slice(0, 13) + ":00";
    const di = hr.time.indexOf(hourNow), dm = di >= 0 && hr.snow_depth ? hr.snow_depth[di] : null;
    const wd = cur.wind_direction_10m;
    return {
      detail: forecastDetail(d, now),
      wind_dir: wd == null ? "" : COMPASS[Math.round((wd % 360) / 45) % 8],
      snow_depth_model: dm == null ? null : (METRIC ? Math.round(dm * 100) : Math.round(dm * 39.37)),
      next_24h: summary(new Date(+now), new Date(+now + 24 * H)),
      next_24_48h: summary(new Date(+now + 24 * H), new Date(+now + 48 * H)),
      snow_last_12h: toSnow(last12), snow_to_9am: toSnow(to9),
      temp: Math.round(cur.temperature_2m),
      condition: describe(code),
      wind_speed: Math.round(cur.wind_speed_10m),
      wind_gust: cur.wind_gusts_10m != null ? Math.round(cur.wind_gusts_10m) : null,
      powder: toSnow(last12 + to9),
      snow_past_24h: toSnow(past24),
      is_snowing: code in SNOW_CODES,
      snow_intensity: SNOW_CODES[code] || 0,
      sunrise, sunset,
    };
  }

  // The glass screen's extra forecast: feels-like, today's high/low, the next 24 hours and yesterday + 7 days
  function forecastDetail(d, now) {
    const cur = d.current, hr = d.hourly, dl = d.daily, rank = c => describe(c ?? 0).rank;
    const worst = codes => codes.filter(c => c != null).reduce((a, b) => (a == null || rank(b) > rank(a) ? b : a), null);
    const startHour = cur.time.slice(0, 13) + ":00";
    const i0 = Math.max(0, hr.time.indexOf(startHour));
    const hours = [];
    for (let i = i0; i < Math.min(hr.time.length, i0 + 24); i++) hours.push({
      time: hr.time[i], code: hr.weather_code[i], temp: Math.round(hr.temperature_2m[i]),
      pop: hr.precipitation_probability?.[i] ?? 0, snow: toSnow(hr.snowfall[i] || 0), day: hr.is_day?.[i] ?? 1,
    });
    const codesBetween = (from, to) => hr.time.map((t, i) => [localTime(t), i])
      .filter(([ts]) => ts >= from && ts < to).map(([, i]) => hr.weather_code[i]);
    const today = cur.time.slice(0, 10);
    const days = (dl.time || []).map((date, i) => {
      const at = h => { const x = new Date(date + "T00:00"); x.setHours(h); return x; };
      return {
        date, yesterday: date < today, today: date === today,
        hi: Math.round(dl.temperature_2m_max[i]), lo: Math.round(dl.temperature_2m_min[i]),
        pop: dl.precipitation_probability_max?.[i] ?? 0,
        day_code: worst(codesBetween(at(9), at(17))) ?? dl.weather_code[i],
        night_code: worst(codesBetween(at(21), at(29))) ?? dl.weather_code[i],
      };
    }).filter(x => x.date >= addDays(today, -1)).slice(0, 8);
    const t = days.find(x => x.today) || {};
    return { feels: Math.round(cur.apparent_temperature), is_day: cur.is_day, hi: t.hi, lo: t.lo, hours, days };
  }
  function addDays(iso, n) { const x = new Date(iso + "T12:00"); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }

  // ---------------- drive times (TomTom with traffic, or OSRM without) ----------------
  async function fetchDrive(r) {
    const h = from();
    if (KEYS.tomtom && !tomtomBlocked) {
      const url = `https://api.tomtom.com/routing/1/calculateRoute/${h.lat},${h.lon}:${r.lat},${r.lon}/json?` +
        new URLSearchParams({ key: KEYS.tomtom, traffic: "true", travelMode: "car", computeTravelTimeFor: "all" });
      const s = (await getJSON(url)).routes[0].summary;
      return {
        minutes: Math.round(s.travelTimeInSeconds / 60),
        normal_minutes: Math.round((s.noTrafficTravelTimeInSeconds ?? s.travelTimeInSeconds) / 60),
        delay_minutes: Math.round((s.trafficDelayInSeconds || 0) / 60),
        miles: Math.round(s.lengthInMeters / 1609.34), live_traffic: true, source: "TomTom",
      };
    }
    const route = (await getJSON(`https://router.project-osrm.org/route/v1/driving/${h.lon},${h.lat};${r.lon},${r.lat}?overview=false`)).routes[0];
    const m = Math.round(route.duration / 60);
    return { minutes: m, normal_minutes: m, delay_minutes: 0, miles: Math.round(route.distance / 1609.34), live_traffic: false, source: "OSRM" };
  }

  // ---------------- CDOT road events (closures, chain/traction laws) ----------------
  const TEXT_KEYS = ["travelerInformationMessage", "description", "headline", "comment", "name", "type",
                     "eventType", "condition", "primaryLocation", "additionalInfo"];
  const ROUTE_KEYS = ["routeName", "route", "roadName", "roadwayName", "routeId"];

  function flatten(o, out = {}) {
    if (Array.isArray(o)) o.forEach(v => flatten(v, out));
    else if (o && typeof o === "object") for (const k in o) {
      const v = o[k];
      if (v && typeof v === "object") flatten(v, out); else if (v != null && !(k in out)) out[k] = String(v);
    }
    return out;
  }
  function coords(geom) {
    const pts = [];
    const walk = x => {
      if (Array.isArray(x) && x.length >= 2 && typeof x[0] === "number" && typeof x[1] === "number") pts.push([x[1], x[0]]);
      else if (Array.isArray(x)) x.forEach(walk);
    };
    if (geom) walk(geom.coordinates);
    return pts;
  }
  function normalise(f, feed) {
    const p = flatten(f.properties || f);
    const text = [...new Set(TEXT_KEYS.filter(k => p[k]).map(k => p[k]))].join(" · ");
    const route = ROUTE_KEYS.filter(k => p[k]).map(k => p[k]).join(" ");
    if (!text && !route) return null;
    const blob = (text + " " + route).toLowerCase();
    let level = "info";
    if (/\bclos(ed|ure)\b/.test(blob)) level = "closed";
    else if ((blob.includes("chain") || blob.includes("traction")) && blob.includes("commercial") && !blob.includes("passenger")) level = "trucks";
    else if (blob.includes("chain") || blob.includes("traction")) level = "chains";
    else if (feed === "roadConditions" && /snow|ice|icy|slush/.test(blob)) level = "slick";
    return { route, text: text.slice(0, 220), level, points: coords(f.geometry) };
  }
  function routeRegex(name) {
    const m = name.toLowerCase().match(/^\s*([a-z.\s]+?)[\s-]*(\d+)\s*$/);
    if (!m) return new RegExp(name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const prefix = m[1].trim().replace(/\./g, ""), num = m[2];
    const P = prefix === "i" || prefix === "interstate" ? "(?:i|interstate)"
            : ["us", "us highway", "us hwy"].includes(prefix) ? "(?:us|u\\.s\\.)(?:\\s*(?:highway|hwy))?"
            : "(?:co|sh|colorado|state\\s*(?:highway|hwy)|highway|hwy)";
    return new RegExp("\\b" + P + "[\\s-]*" + num + "[nsew]?\\b");
  }
  function eventsForResort(events, r, pad = 0.15) {
    const h = from() || r, wanted = (r.roads || []).map(routeRegex);
    if (!wanted.length) return { status: "clear", events: [] };   // no Colorado roads on the way (CDOT only covers Colorado)
    const latLo = Math.min(h.lat, r.lat) - pad, latHi = Math.max(h.lat, r.lat) + pad;
    const lonLo = Math.min(h.lon, r.lon) - pad, lonHi = Math.max(h.lon, r.lon) + pad;
    const hits = [], seen = new Set();
    for (const ev of events) {
      if (seen.has(ev.text)) continue;
      const blob = (ev.route || ev.text).toLowerCase();   // match the event's own road
      if (wanted.length && !wanted.some(w => w.test(blob))) continue;
      if (ev.points.length && !ev.points.some(([la, lo]) => la >= latLo && la <= latHi && lo >= lonLo && lo <= lonHi)) continue;
      seen.add(ev.text);
      hits.push({ route: ev.route, text: ev.text, level: ev.level });
    }
    const order = { closed: 0, chains: 1, slick: 2, trucks: 3, info: 4 };
    hits.sort((a, b) => order[a.level] - order[b.level]);
    return { status: hits.length ? hits[0].level : "clear", events: hits.slice(0, 4) };
  }
  async function fetchRoadEvents() {
    const events = [];
    for (const feed of ["incidents", "roadConditions"]) {
      const d = await getJSON(`https://data.cotrip.org/api/v1/${feed}?apiKey=${encodeURIComponent(KEYS.cotrip)}`);
      const feats = d.features || (Array.isArray(d) ? d : []);
      feats.forEach(f => { const ev = normalise(f, feed); if (ev) events.push(ev); });
    }
    return events;
  }

  // ---------------- where drive times start: the phone's location ----------------
  let here = null, hereError = null, locating = null;
  const from = () => here;
  function locate() {
    if (locating) return locating;              // one request at a time; drive times and road alerts share it
    locating = new Promise(resolve => {
      if (!navigator.geolocation) { hereError = "This device can't share its location"; return resolve(); }
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      // Safety net: some phones never answer at all (e.g. the permission prompt didn't appear,
      // or Location is switched off). Don't wait forever: after 25 s say so, and keep listening.
      const giveUp = setTimeout(() => { if (!here) hereError = "Couldn't get your location"; notify(); finish(); }, 25000);
      navigator.geolocation.getCurrentPosition(
        pos => {
          const late = done;
          here = { lat: pos.coords.latitude, lon: pos.coords.longitude }; hereError = null;
          clearTimeout(giveUp); finish();
          if (late) { lastRun.driving = 0; lastRun.roads = 0; runDue(false); }   // answer came late: fetch drive times now
        },
        err => { hereError = err.code === 1 ? "Location is off for this app" : "Couldn't find your location"; clearTimeout(giveUp); finish(); },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 5 * 60e3 });
    }).finally(() => { locating = null; });
    return locating;
  }
  const milesBetween = (a, b) => {
    const R = 3959, rad = x => x * Math.PI / 180, dLa = rad(b.lat - a.lat), dLo = rad(b.lon - a.lon);
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };

  // ---------------- jobs ----------------
  const jobs = {
    async weather() {
      let fails = 0, err = null;
      await Promise.all(C.resorts.map(async r => {
        try { store(r.name, "weather", await fetchWeather(r)); }
        catch (e) {                                  // one quick retry before giving up until the next refresh
          await new Promise(ok => setTimeout(ok, 2000));
          try { store(r.name, "weather", await fetchWeather(r)); } catch (e2) { fails++; err = e2; store(r.name, "weather", null, e2); }
        }
      }));
      setStatus("weather", !fails, fails ? `${fails} resort(s) failed: ${err}` : "Open-Meteo OK");
    },
    async driving() {
      const before = here;
      await locate();                               // refresh the phone's position first
      if (before && here && milesBetween(before, here) > 1) lastRun.roads = 0;   // moved: re-filter road alerts too
      if (!here) { setStatus("driving", false, hereError); notify(); return; }
      let fails = 0, err = null;
      // One at a time: TomTom's free plan only allows a few requests per second, so six at once got one refused
      const run = async () => {
        for (const r of C.resorts) {
          try { store(r.name, "driving", await fetchDrive(r)); } catch (e) { fails++; err = e; store(r.name, "driving", null, e); }
          await new Promise(ok => setTimeout(ok, 250));
        }
      };
      await run();
      if (fails && KEYS.tomtom && !tomtomBlocked && looksBlocked(err)) {
        tomtomBlocked = true; fails = 0; await run();          // fall back to OSRM (no traffic)
      }
      setStatus("driving", !fails,
        fails ? `${fails} resort(s) failed: ${err}`
        : tomtomBlocked ? "TomTom was blocked in this browser; using OSRM (no live traffic)"
        : KEYS.tomtom ? "TomTom OK (live traffic)" : "OSRM OK (no TomTom key, so no live traffic)");
    },
    async roads() {
      if (!KEYS.cotrip) { setStatus("roads", false, "Off: no CDOT key"); return; }
      if (!here) await locate();
      if (roadsBlocked) return;
      try {
        const events = await fetchRoadEvents();
        C.resorts.forEach(r => store(r.name, "roads", eventsForResort(events, r)));
        setStatus("roads", true, `CDOT OK (${events.length} events statewide)`);
      } catch (e) {
        if (looksBlocked(e)) {
          roadsBlocked = true;                                    // stop trying; hide road info quietly
          C.resorts.forEach(r => { delete cache[r.name].roads; });
          setStatus("roads", false, "Blocked: CDOT doesn't allow requests from web apps. Road alerts are off here (the Android app isn't affected).");
        } else {
          C.resorts.forEach(r => store(r.name, "roads", null, e));
          setStatus("roads", false, String(e));
        }
      }
    },
  };
  const lastRun = {};
  function setStatus(name, ok, msg) { status[name] = { ok, msg, time: Date.now() }; }

  async function run(name) {
    lastRun[name] = Date.now();
    await jobs[name]();
    persist(); notify();
  }
  // Returns a promise that resolves when every job it started has finished
  function runDue(force) {
    const running = [];
    for (const name in jobs) {
      const every = 60e3 * Math.max(1, C.refresh_minutes?.[name] || 10);
      if (force || !lastRun[name] || Date.now() - lastRun[name] >= every) running.push(run(name));
    }
    return Promise.all(running);
  }

  // Logos: look for logos/<Resort Name>.svg|png|webp bundled with the app
  function findLogos() {
    C.resorts.forEach(r => {
      const tryExt = (base, exts, key, store) => {
        if (!exts.length) return;
        const url = `logos/${encodeURIComponent(base)}.${exts[0]}`, img = new Image();
        img.onload = () => { store[key] = url; notify(); };
        img.onerror = () => tryExt(base, exts.slice(1), key, store);
        img.src = url;
      };
      tryExt(r.name, ["svg", "png", "webp"], r.name, logos);
    });
  }

  function start() {
    findLogos();
    runDue(true);
    setInterval(() => runDue(false), 30e3);
    // Android pauses the app in the background; catch up as soon as it's visible again
    document.addEventListener("visibilitychange", () => { if (!document.hidden) runDue(false); });
  }

  function getData() {
    return {
      home: "your location",
      origin: { found: !!here, error: here ? null : hereError, lat: here?.lat ?? null, lon: here?.lon ?? null },
      metric: METRIC,
      clock_24h: !!C.display.clock_24h,
      roads_enabled: !!KEYS.cotrip && !roadsBlocked,
      refresh_minutes: C.refresh_minutes,
      thresholds: { amber: 0.25, red: 0.50, wind_gust: 40 },
      server_time: Date.now() / 1000,
      title: "Mountain Report",
      dev: { active: false, time: null },
      resorts: C.resorts.map(r => ({
        name: r.name, short_name: r.short_name || null, logo: logos[r.name] || null, far: !!r.far, lat: r.lat, lon: r.lon, side: r.side || null,
        ...JSON.parse(JSON.stringify(cache[r.name])),
      })),
    };
  }

  return {
    start, getData,
    onChange: fn => listeners.push(fn),
    hasData: () => C.resorts.some(r => cache[r.name].weather?.data),
    status: () => JSON.parse(JSON.stringify(status)),
    keys: () => ({ tomtom: KEYS.tomtom || "", cotrip: KEYS.cotrip || "" }),
    defaultKeys: () => ({ tomtom: C.api_keys?.tomtom || "", cotrip: C.api_keys?.cotrip || "" }),
    // Save replacement keys. A key equal to the built-in one (or left blank) goes back to the built-in one.
    saveKeys(k) {
      const def = C.api_keys || {}, out = {};
      for (const name of ["tomtom", "cotrip"]) { const v = (k[name] || "").trim(); if (v && v !== def[name]) out[name] = v; }
      localStorage.setItem(KEY_STORE, JSON.stringify(out)); location.reload();
    },
    refreshNow() { return runDue(true); },     // fetch everything now; resolves when done

  };
})();

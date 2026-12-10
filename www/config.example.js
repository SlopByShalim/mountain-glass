// ============================================================
//  Mountain Glass (Android) — settings
//  Edit this file, then rebuild the app:  npx cap sync  →  build in Android Studio
//  (See README.md, "Changing settings".)
// ============================================================

window.CONFIG = {
  // Drive times always start from wherever the phone is (it asks for location permission once).

  // Resorts: picked in the app (menu → Mountains), up to 6. The full list is in catalog.js.

  // API keys. Put your real keys in www/config.js (a copy of this file). config.js is never uploaded to GitHub.
  api_keys: {
    tomtom: "",   // live-traffic drive times (blank = OSRM, no traffic)
    cotrip: "",     // CDOT road events (blank = off)
  },

  // How often to fetch fresh data (minutes)
  refresh_minutes: { weather: 15, driving: 10, roads: 5 },

  display: {
    units: "imperial",        // "imperial" or "metric"
    clock_24h: false,
  },
};

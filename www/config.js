// ============================================================
//  Mountain Glass (Android) — settings
//  Edit this file, then rebuild the app:  npx cap sync  →  build in Android Studio
//  (See README.md, "Changing settings".)
//  This file is on GitHub, so keep the API keys below blank here. Add your keys in the app
//  (welcome screen / menu → API keys), or in www/config.local.js, which is never uploaded.
// ============================================================

window.CONFIG = {
  // Drive times always start from wherever the phone is (it asks for location permission once).

  // Resorts: picked in the app (menu → Mountains), up to 6. The full list is in catalog.js.

  // API keys: leave blank here (this file is public). With no keys, the app's welcome screen helps
  // you get and enter them. To build your own copy with keys inside, use www/config.local.js (see README).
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

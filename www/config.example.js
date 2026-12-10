// ============================================================
//  Mountain Glass (Android) — settings
//  Edit this file, then rebuild the app:  npx cap sync  →  build in Android Studio
//  (See README.md, "Changing settings".)
// ============================================================

window.CONFIG = {
  // Drive times always start from wherever the phone is (it asks for location permission once).

  // Resorts, in the order they appear on the overview and when swiping.
  // elevation_ft → height the forecast is calculated for (roughly mid-mountain).
  // roads → highways to watch for closures / chain laws ("CO 119" = "SH 119").
  resorts: [
    { name: "Breckenridge", short_name: "Breck", lat: 39.4817, lon: -106.0384, elevation_ft: 11000, roads: ["I-70", "CO 9"] },
    { name: "Copper Mountain", short_name: "Copper", lat: 39.5022, lon: -106.1511, elevation_ft: 11000, roads: ["I-70"] },
    { name: "Keystone",        lat: 39.6050, lon: -105.9437, elevation_ft: 10800, roads: ["I-70", "US 6"] },
    { name: "Winter Park",     lat: 39.8868, lon: -105.7625, elevation_ft: 10500, roads: ["I-70", "US 40"] },
    { name: "Eldora",          lat: 39.9375, lon: -105.5830, elevation_ft: 10000, roads: ["CO 93", "CO 119"] },
    { name: "Steamboat", far: true, lat: 40.4572, lon: -106.8045, elevation_ft: 8700, roads: ["I-70", "US 40", "CO 9"] },
  ],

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

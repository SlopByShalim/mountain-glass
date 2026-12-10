// ============================================================
//  Resorts you can pick in the app (menu → Mountains). Up to 6 at a time.
//  lat/lon: the resort's base area · elevation_ft: about mid-mountain (the forecast is made for this height)
//  roads: Colorado highways to watch for CDOT closures / chain laws on the way (CDOT only covers Colorado)
//  name: also the logo file name in www/logos (e.g. "Vail.png")
// ============================================================
window.CATALOG = {
  EPIC: {
    "Rockies": [
      { name: "Vail", state: "CO", lat: 39.6403, lon: -106.3742, elevation_ft: 9850, roads: ["I-70"] },
      { name: "Beaver Creek", state: "CO", lat: 39.6042, lon: -106.5165, elevation_ft: 9800, roads: ["I-70"] },
      { name: "Breckenridge", state: "CO", lat: 39.4817, lon: -106.0384, elevation_ft: 11000, roads: ["I-70", "CO 9"], short_name: "Breck" },
      { name: "Keystone", state: "CO", lat: 39.6050, lon: -105.9437, elevation_ft: 10800, roads: ["I-70", "US 6"] },
      { name: "Crested Butte", state: "CO", lat: 38.8986, lon: -106.9650, elevation_ft: 10750, roads: ["US 285", "US 50", "CO 135"] },
      { name: "Park City", state: "UT", lat: 40.6514, lon: -111.5080, elevation_ft: 8400, roads: ["I-70"] },
    ],
    "West": [
      { name: "Heavenly", state: "CA", lat: 38.9353, lon: -119.9400, elevation_ft: 8300 },
      { name: "Kirkwood", state: "CA", lat: 38.6850, lon: -120.0654, elevation_ft: 8800 },
      { name: "Northstar", state: "CA", lat: 39.2746, lon: -120.1210, elevation_ft: 7500 },
      { name: "Stevens Pass", state: "WA", lat: 47.7448, lon: -121.0890, elevation_ft: 4950 },
    ],
    "Northeast": [
      { name: "Stowe", state: "VT", lat: 44.5303, lon: -72.7814, elevation_ft: 2950 },
      { name: "Attitash", state: "NH", lat: 44.0826, lon: -71.2291, elevation_ft: 1500 },
      { name: "Okemo", state: "VT", lat: 43.4017, lon: -72.7170, elevation_ft: 2250 },
      { name: "Crotched", state: "NH", lat: 42.9987, lon: -71.8740, elevation_ft: 1500 },
      { name: "Wildcat", state: "NH", lat: 44.2639, lon: -71.2390, elevation_ft: 3000 },
      { name: "Hunter", state: "NY", lat: 42.2026, lon: -74.2251, elevation_ft: 2400 },
      { name: "Mount Snow", state: "VT", lat: 42.9602, lon: -72.9204, elevation_ft: 2750 },
      { name: "Mount Sunapee", state: "NH", lat: 43.3317, lon: -72.0798, elevation_ft: 2000 },
    ],
    "Midwest": [
      { name: "Afton Alps", state: "MN", lat: 44.8580, lon: -92.7880, elevation_ft: 900 },
      { name: "Mt Brighton", state: "MI", lat: 42.5420, lon: -83.8100, elevation_ft: 1050 },
      { name: "Mad River Mountain", state: "OH", lat: 40.3170, lon: -83.6880, elevation_ft: 1300, short_name: "Mad River" },
      { name: "Wilmot Mountain", state: "WI", lat: 42.5060, lon: -88.1830, elevation_ft: 1000, short_name: "Wilmot" },
      { name: "Alpine Valley", state: "OH", lat: 41.5220, lon: -81.2670, elevation_ft: 1200 },
      { name: "Snow Creek", state: "MO", lat: 39.4170, lon: -94.9060, elevation_ft: 950 },
      { name: "Boston Mills Brandywine", state: "OH", lat: 41.2630, lon: -81.5600, elevation_ft: 1000, short_name: "Boston Mills", label: "Boston Mills / Brandywine" },
      { name: "Hidden Valley MO", state: "MO", lat: 38.5440, lon: -90.6710, elevation_ft: 650, short_name: "Hidden Valley", label: "Hidden Valley" },
      { name: "Paoli Peaks", state: "IN", lat: 38.5660, lon: -86.5130, elevation_ft: 800 },
    ],
    "Mid Atlantic": [
      { name: "Seven Springs", state: "PA", lat: 40.0230, lon: -79.2970, elevation_ft: 2600 },
      { name: "Laurel Mountain", state: "PA", lat: 40.1590, lon: -79.1680, elevation_ft: 2400, short_name: "Laurel" },
      { name: "Liberty Mountain", state: "PA", lat: 39.7630, lon: -77.3750, elevation_ft: 900, short_name: "Liberty" },
      { name: "Hidden Valley PA", state: "PA", lat: 40.0520, lon: -79.2530, elevation_ft: 2700, short_name: "Hidden Valley", label: "Hidden Valley" },
      { name: "Jack Frost", state: "PA", lat: 41.1050, lon: -75.6550, elevation_ft: 1700 },
      { name: "Big Boulder", state: "PA", lat: 41.0430, lon: -75.6020, elevation_ft: 1950 },
      { name: "Roundtop Mountain", state: "PA", lat: 40.1110, lon: -76.9280, elevation_ft: 1050, short_name: "Roundtop" },
      { name: "Whitetail", state: "PA", lat: 39.7410, lon: -77.9330, elevation_ft: 1350 },
    ],
  },
  IKON: {
    "Rockies": [
      { name: "Alta", state: "UT", lat: 40.5884, lon: -111.6386, elevation_ft: 9800, roads: ["I-70"] },
      { name: "Arapahoe Basin", state: "CO", lat: 39.6425, lon: -105.8719, elevation_ft: 11800, roads: ["I-70", "US 6"], short_name: "A-Basin" },
      { name: "Aspen Snowmass", state: "CO", lat: 39.2084, lon: -106.9490, elevation_ft: 10300, roads: ["I-70", "CO 82"], short_name: "Aspen" },
      { name: "Big Sky", state: "MT", lat: 45.2857, lon: -111.4012, elevation_ft: 9300, roads: ["I-25"] },
      { name: "Brighton", state: "UT", lat: 40.5980, lon: -111.5832, elevation_ft: 9600, roads: ["I-70"] },
      { name: "Copper Mountain", state: "CO", lat: 39.5022, lon: -106.1511, elevation_ft: 11000, roads: ["I-70"], short_name: "Copper" },
      { name: "Deer Valley", state: "UT", lat: 40.6374, lon: -111.4783, elevation_ft: 8100, roads: ["I-70"] },
      { name: "Eldora", state: "CO", lat: 39.9375, lon: -105.5830, elevation_ft: 10000, roads: ["CO 93", "CO 119"] },
      { name: "Jackson Hole", state: "WY", lat: 43.5877, lon: -110.8279, elevation_ft: 8400, roads: ["I-25"] },
      { name: "Snowbasin", state: "UT", lat: 41.2160, lon: -111.8569, elevation_ft: 7900, roads: ["I-70"] },
      { name: "Snowbird", state: "UT", lat: 40.5830, lon: -111.6556, elevation_ft: 9400, roads: ["I-70"] },
      { name: "Solitude", state: "UT", lat: 40.6199, lon: -111.5919, elevation_ft: 9200, roads: ["I-70"] },
      { name: "Steamboat", state: "CO", lat: 40.4572, lon: -106.8045, elevation_ft: 8700, roads: ["I-70", "US 40", "CO 9"] },
      { name: "Taos", state: "NM", lat: 36.5960, lon: -105.4545, elevation_ft: 10800, roads: ["I-25", "US 285", "US 160"] },
      { name: "Winter Park", state: "CO", lat: 39.8868, lon: -105.7625, elevation_ft: 10500, roads: ["I-70", "US 40"] },
    ],
    "West Coast/Pacific NW": [
      { name: "Alyeska", state: "AK", lat: 60.9705, lon: -149.0980, elevation_ft: 2000 },
      { name: "Big Bear Mountain", state: "CA", lat: 34.2364, lon: -116.8900, elevation_ft: 8000, short_name: "Big Bear" },
      { name: "Crystal Mountain", state: "WA", lat: 46.9282, lon: -121.5045, elevation_ft: 5700, short_name: "Crystal" },
      { name: "June Mountain", state: "CA", lat: 37.7676, lon: -119.0907, elevation_ft: 8800, short_name: "June" },
      { name: "Mammoth Mountain", state: "CA", lat: 37.6308, lon: -119.0326, elevation_ft: 9500, short_name: "Mammoth" },
      { name: "Mt. Bachelor", state: "OR", lat: 43.9792, lon: -121.6886, elevation_ft: 7400 },
      { name: "Palisades Tahoe", state: "CA", lat: 39.1970, lon: -120.2357, elevation_ft: 7600, short_name: "Palisades" },
      { name: "Schweitzer", state: "ID", lat: 48.3678, lon: -116.6229, elevation_ft: 5550 },
      { name: "Sierra-at-Tahoe", state: "CA", lat: 38.7999, lon: -120.0808, elevation_ft: 7700, short_name: "Sierra" },
      { name: "Snow Valley", state: "CA", lat: 34.2245, lon: -117.0373, elevation_ft: 7300 },
      { name: "Sun Valley", state: "ID", lat: 43.6716, lon: -114.3644, elevation_ft: 7400 },
      { name: "The Summit at Snoqualmie", state: "WA", lat: 47.4213, lon: -121.4135, elevation_ft: 4000, short_name: "Snoqualmie" },
    ],
    "Midwest/East": [
      { name: "Blue Mountain", state: "PA", lat: 40.8100, lon: -75.5200, elevation_ft: 1000 },
      { name: "Boyne Mountain", state: "MI", lat: 45.1650, lon: -84.9300, elevation_ft: 900, short_name: "Boyne" },
      { name: "Camelback", state: "PA", lat: 41.0520, lon: -75.3560, elevation_ft: 1700 },
      { name: "Granite Peak", state: "WI", lat: 44.9330, lon: -89.6830, elevation_ft: 1350 },
      { name: "Killington-Pico", state: "VT", lat: 43.6260, lon: -72.7960, elevation_ft: 2700, short_name: "Killington" },
      { name: "Loon Mountain", state: "NH", lat: 44.0360, lon: -71.6210, elevation_ft: 2000, short_name: "Loon" },
      { name: "Lutsen Mountains", state: "MN", lat: 47.6630, lon: -90.7160, elevation_ft: 1150, short_name: "Lutsen" },
      { name: "Snowriver", state: "MI", lat: 46.4880, lon: -90.0510, elevation_ft: 1500 },
      { name: "Snowshoe", state: "WV", lat: 38.4120, lon: -79.9940, elevation_ft: 4100 },
      { name: "Stratton", state: "VT", lat: 43.1130, lon: -72.9080, elevation_ft: 2900 },
      { name: "Sugarbush", state: "VT", lat: 44.1360, lon: -72.8940, elevation_ft: 2800 },
      { name: "Sugarloaf", state: "ME", lat: 45.0314, lon: -70.3131, elevation_ft: 2800 },
      { name: "Sunday River", state: "ME", lat: 44.4730, lon: -70.8570, elevation_ft: 2000 },
      { name: "The Highlands", state: "MI", lat: 45.4660, lon: -84.9250, elevation_ft: 1050, short_name: "Highlands" },
    ],
  },
};

// ---- which resorts are picked (saved on the phone; menu → Mountains changes it) ----
(function () {
  const STORE = "mountain-glass-resorts", MAX = 6;
  const DEFAULT = ["Breckenridge", "Copper Mountain", "Keystone", "Winter Park", "Eldora", "Steamboat"];
  const all = {};
  const CATALOG = window.CATALOG;
  for (const pass in CATALOG) for (const region in CATALOG[pass])
    CATALOG[pass][region].forEach(r => { all[r.name] = { ...r, pass, region }; });
  let picked = null;
  try { picked = JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { /* none saved */ }
  if (!Array.isArray(picked)) picked = DEFAULT;
  picked = picked.filter(n => all[n]).slice(0, MAX);
  if (!picked.length) picked = DEFAULT;
  window.CONFIG.resorts = picked.map(n => all[n]);
  window.RESORT_PICKS = {
    MAX, all, picked: picked.slice(),
    save(names) { localStorage.setItem(STORE, JSON.stringify(names.slice(0, MAX))); location.reload(); },
  };
})();

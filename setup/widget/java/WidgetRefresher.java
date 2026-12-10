package __PACKAGE__;

import android.content.Context;
import android.content.SharedPreferences;
import android.location.Location;
import android.location.LocationManager;
import android.text.TextUtils;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONTokener;

/**
 * Refreshes the widget's data without opening the app (tap the widget's right third).
 * The same lookups the app does, in plain Java: Open-Meteo weather, CDOT road alerts, TomTom drive times.
 * Everything it needs (resorts, keys, last position, icon pictures) was saved by the app in www/widget.js.
 * Runs on a background thread.
 */
class WidgetRefresher {

    // ---------------- small helpers ----------------
    /** Only for automated tests: answer web requests without the network. Never set in the app. */
    interface Fetcher { String fetch(String url) throws IOException; }
    static Fetcher testFetcher = null;

    static String get(String url) throws IOException {
        if (testFetcher != null) return testFetcher.fetch(url);
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(6000);
        c.setReadTimeout(12000);
        c.setRequestProperty("User-Agent", "MountainGlass-widget");
        try {
            int code = c.getResponseCode();
            if (code >= 400) throw new IOException("HTTP " + code);
            BufferedReader in = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
            StringBuilder sb = new StringBuilder();
            char[] buf = new char[8192];
            int n;
            while ((n = in.read(buf)) > 0) sb.append(buf, 0, n);
            in.close();
            return sb.toString();
        } finally {
            c.disconnect();
        }
    }

    static String fmtDrive(int minutes) {
        int h = minutes / 60, m = minutes % 60;
        return h > 0 ? String.format(Locale.US, "%dh %02dm", h, m) : m + "m";
    }

    /** Same icon names as the app's iconKind(): which weather picture to show. */
    static String iconKind(int code, boolean day) {
        if (code <= 1) return day ? "sun" : "moon";
        if (code == 2) return day ? "pcDay" : "pcNight";
        if (code == 3 || code == 45 || code == 48) return "cloud";
        if ((code >= 71 && code <= 77) || code == 85 || code == 86) return day ? "snow" : "snowNight";
        if (code >= 95) return "storm";
        return "rain";
    }

    /** Where drive times start: the phone's last known position, else the last one the app saw. */
    static double[] origin(Context ctx, JSONObject cfg) {
        try {
            LocationManager lm = (LocationManager) ctx.getSystemService(Context.LOCATION_SERVICE);
            Location best = null;
            for (String p : new String[] { LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER, LocationManager.PASSIVE_PROVIDER }) {
                try {
                    Location l = lm.getLastKnownLocation(p);
                    if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
                } catch (Exception ignored) { /* provider off or no permission in the background */ }
            }
            if (best != null) return new double[] { best.getLatitude(), best.getLongitude() };
        } catch (Exception ignored) { }
        JSONObject o = cfg.optJSONObject("origin");
        if (o != null && o.has("lat") && o.has("lon")) return new double[] { o.optDouble("lat"), o.optDouble("lon") };
        return null;
    }

    // ---------------- CDOT road events (same rules as the app's data.js) ----------------
    static class Ev {
        String route, text, level;
        List<double[]> pts = new ArrayList<>();
    }

    static final String[] TEXT_KEYS = { "travelerInformationMessage", "description", "headline", "comment", "name", "type",
            "eventType", "condition", "primaryLocation", "additionalInfo" };
    static final String[] ROUTE_KEYS = { "routeName", "route", "roadName", "roadwayName", "routeId" };

    static void flatten(Object o, Map<String, String> out) {
        if (o instanceof JSONArray) {
            JSONArray a = (JSONArray) o;
            for (int i = 0; i < a.length(); i++) flatten(a.opt(i), out);
        } else if (o instanceof JSONObject) {
            JSONObject j = (JSONObject) o;
            Iterator<String> keys = j.keys();
            while (keys.hasNext()) {
                String k = keys.next();
                Object v = j.opt(k);
                if (v instanceof JSONObject || v instanceof JSONArray) flatten(v, out);
                else if (v != null && v != JSONObject.NULL && !out.containsKey(k)) out.put(k, String.valueOf(v));
            }
        }
    }

    static void coords(Object x, List<double[]> pts) {
        if (!(x instanceof JSONArray)) return;
        JSONArray a = (JSONArray) x;
        if (a.length() >= 2 && a.opt(0) instanceof Number && a.opt(1) instanceof Number) {
            pts.add(new double[] { a.optDouble(1), a.optDouble(0) });     // [lon, lat] -> lat, lon
        } else {
            for (int i = 0; i < a.length(); i++) coords(a.opt(i), pts);
        }
    }

    static final Pattern CLOSED = Pattern.compile("\\bclos(ed|ure)\\b");
    static final Pattern SLICK = Pattern.compile("snow|ice|icy|slush");

    static Ev normalise(JSONObject f, String feed) {
        Map<String, String> p = new LinkedHashMap<>();
        Object props = f.opt("properties");
        flatten(props instanceof JSONObject ? props : f, p);
        Set<String> texts = new LinkedHashSet<>();
        for (String k : TEXT_KEYS) if (p.containsKey(k) && !p.get(k).isEmpty()) texts.add(p.get(k));
        List<String> routes = new ArrayList<>();
        for (String k : ROUTE_KEYS) if (p.containsKey(k) && !p.get(k).isEmpty()) routes.add(p.get(k));
        String text = TextUtils.join(" · ", texts), route = TextUtils.join(" ", routes);   // (String.join needs Android 8+)
        if (text.isEmpty() && route.isEmpty()) return null;
        String blob = (text + " " + route).toLowerCase(Locale.US);
        String level = "info";
        boolean chainish = blob.contains("chain") || blob.contains("traction");
        if (CLOSED.matcher(blob).find()) level = "closed";
        else if (chainish && blob.contains("commercial") && !blob.contains("passenger")) level = "trucks";
        else if (chainish) level = "chains";
        else if (feed.equals("roadConditions") && SLICK.matcher(blob).find()) level = "slick";
        Ev ev = new Ev();
        ev.route = route;
        ev.text = text.length() > 220 ? text.substring(0, 220) : text;
        ev.level = level;
        JSONObject geom = f.optJSONObject("geometry");
        if (geom != null) coords(geom.opt("coordinates"), ev.pts);
        return ev;
    }

    static Pattern routeRegex(String name) {
        String lower = name.toLowerCase(Locale.US);
        Matcher m = Pattern.compile("^\\s*([a-z.\\s]+?)[\\s-]*(\\d+)\\s*$").matcher(lower);
        if (!m.find()) return Pattern.compile(Pattern.quote(lower));
        String prefix = m.group(1).trim().replace(".", ""), num = m.group(2);
        String P = (prefix.equals("i") || prefix.equals("interstate")) ? "(?:i|interstate)"
                : (prefix.equals("us") || prefix.equals("us highway") || prefix.equals("us hwy")) ? "(?:us|u\\.s\\.)(?:\\s*(?:highway|hwy))?"
                : "(?:co|sh|colorado|state\\s*(?:highway|hwy)|highway|hwy)";
        return Pattern.compile("\\b" + P + "[\\s-]*" + num + "[nsew]?\\b");
    }

    static int rank(String level) {
        switch (level) {
            case "closed": return 0;
            case "chains": return 1;
            case "slick": return 2;
            case "trucks": return 3;
            default: return 4;
        }
    }

    static String label(String level) {
        switch (level) {
            case "closed": return "Closure";
            case "chains": return "Chain law";
            case "trucks": return "Truck chain law";
            case "slick": return "Slick roads";
            default: return "Road info";
        }
    }

    /** The resort's most important alert, or null. Also sets r.flag (closure / chain law on the way). */
    static String alertFor(List<Ev> events, JSONObject r, double[] from) {
        JSONArray roads = r.optJSONArray("roads");
        if (roads == null || roads.length() == 0) return null;
        List<Pattern> wanted = new ArrayList<>();
        for (int i = 0; i < roads.length(); i++) wanted.add(routeRegex(roads.optString(i)));
        double rl = r.optDouble("lat"), ro = r.optDouble("lon");
        double hl = from != null ? from[0] : rl, ho = from != null ? from[1] : ro, pad = 0.15;
        double latLo = Math.min(hl, rl) - pad, latHi = Math.max(hl, rl) + pad;
        double lonLo = Math.min(ho, ro) - pad, lonHi = Math.max(ho, ro) + pad;
        List<Ev> hits = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (Ev ev : events) {
            if (seen.contains(ev.text)) continue;
            String blob = (ev.route.isEmpty() ? ev.text : ev.route).toLowerCase(Locale.US);
            boolean match = false;
            for (Pattern w : wanted) if (w.matcher(blob).find()) { match = true; break; }
            if (!match) continue;
            if (!ev.pts.isEmpty()) {
                boolean inside = false;
                for (double[] q : ev.pts) if (q[0] >= latLo && q[0] <= latHi && q[1] >= lonLo && q[1] <= lonHi) { inside = true; break; }
                if (!inside) continue;
            }
            seen.add(ev.text);
            hits.add(ev);
        }
        if (hits.isEmpty()) return null;
        Collections.sort(hits, (a, b) -> rank(a.level) - rank(b.level));
        Ev top = hits.get(0);
        try { r.put("flag", top.level.equals("closed") || top.level.equals("chains")); } catch (Exception ignored) { }
        String first = top.text.split("(?<=\\.)\\s|·")[0].trim();
        return label(top.level) + (top.route.isEmpty() ? "" : " on " + top.route) + " · " + (first.isEmpty() ? top.text : first);
    }

    // ---------------- the refresh ----------------
    /** Refresh everything the widget shows. Returns true if at least one part came back. */
    static boolean refresh(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(MountainWidget.PREFS, Context.MODE_PRIVATE);
        JSONObject data;
        try { data = new JSONObject(prefs.getString("data", "{}")); } catch (Exception e) { return false; }
        JSONArray resorts = data.optJSONArray("resorts");
        JSONObject cfg = data.optJSONObject("config");
        if (resorts == null || cfg == null || resorts.length() == 0) return false;
        boolean metric = cfg.optBoolean("metric", false);
        JSONObject keys = cfg.optJSONObject("keys");
        String tomtom = keys != null ? keys.optString("tomtom", "") : "";
        String cotrip = keys != null ? keys.optString("cotrip", "") : "";
        JSONObject th = cfg.optJSONObject("thresholds");
        double amber = th != null ? th.optDouble("amber", 0.25) : 0.25, red = th != null ? th.optDouble("red", 0.5) : 0.5;
        JSONObject icons = cfg.optJSONObject("icons");
        double[] from = origin(ctx, cfg);
        boolean any = false;

        // 1) weather: all resorts in one Open-Meteo request
        try {
            StringBuilder la = new StringBuilder(), lo = new StringBuilder(), el = new StringBuilder();
            for (int i = 0; i < resorts.length(); i++) {
                JSONObject r = resorts.getJSONObject(i);
                if (i > 0) { la.append(','); lo.append(','); el.append(','); }
                la.append(r.getDouble("lat"));
                lo.append(r.getDouble("lon"));
                el.append(Math.round(r.optDouble("elevation_ft", 0) * 0.3048));
            }
            String body = get("https://api.open-meteo.com/v1/forecast?latitude=" + la + "&longitude=" + lo + "&elevation=" + el
                    + "&current=temperature_2m,weather_code,is_day&timezone=auto&temperature_unit=" + (metric ? "celsius" : "fahrenheit")).trim();
            JSONArray all = body.startsWith("[") ? new JSONArray(body) : new JSONArray().put(new JSONObject(body));
            for (int i = 0; i < resorts.length() && i < all.length(); i++) {
                JSONObject cur = all.getJSONObject(i).getJSONObject("current"), r = resorts.getJSONObject(i);
                r.put("temp", Math.round(cur.getDouble("temperature_2m")) + "°");
                String kind = iconKind(cur.optInt("weather_code", 0), cur.optInt("is_day", 1) == 1);
                if (icons != null && icons.has(kind)) r.put("icon", icons.getString(kind));
            }
            any = true;
        } catch (Exception ignored) { /* keep the old weather */ }

        // 2) road alerts (CDOT, Colorado only)
        if (!cotrip.isEmpty()) {
            try {
                List<Ev> events = new ArrayList<>();
                for (String feed : new String[] { "incidents", "roadConditions" }) {
                    Object parsed = new JSONTokener(get("https://data.cotrip.org/api/v1/" + feed + "?apiKey=" + URLEncoder.encode(cotrip, "UTF-8"))).nextValue();
                    JSONArray feats = parsed instanceof JSONObject ? ((JSONObject) parsed).optJSONArray("features")
                            : parsed instanceof JSONArray ? (JSONArray) parsed : null;
                    if (feats == null) continue;
                    for (int i = 0; i < feats.length(); i++) {
                        JSONObject f = feats.optJSONObject(i);
                        if (f == null) continue;
                        Ev ev = normalise(f, feed);
                        if (ev != null) events.add(ev);
                    }
                }
                for (int i = 0; i < resorts.length(); i++) {
                    JSONObject r = resorts.getJSONObject(i);
                    r.put("flag", false);
                    String a = alertFor(events, r, from);
                    r.put("alert", a != null ? a : "No road alerts");
                }
                any = true;
            } catch (Exception ignored) { /* keep the old alerts */ }
        }

        // 3) drive times, one resort at a time (TomTom's free plan only allows a few requests per second)
        for (int i = 0; i < resorts.length(); i++) {
            try {
                JSONObject r = resorts.getJSONObject(i);
                String base = r.optString("driveBase", r.optString("drive", "--"));
                String color = r.optString("driveColor", "#FFFFFF");
                if (from == null) {
                    base = "Location off";
                    color = "#FFC24A";
                } else {
                    try {
                        double rl = r.getDouble("lat"), ro = r.getDouble("lon");
                        if (!tomtom.isEmpty()) {
                            String url = String.format(Locale.US, "https://api.tomtom.com/routing/1/calculateRoute/%f,%f:%f,%f/json?key=%s&traffic=true&travelMode=car&computeTravelTimeFor=all",
                                    from[0], from[1], rl, ro, URLEncoder.encode(tomtom, "UTF-8"));
                            JSONObject s = new JSONObject(get(url)).getJSONArray("routes").getJSONObject(0).getJSONObject("summary");
                            int total = s.getInt("travelTimeInSeconds");
                            int normal = s.optInt("noTrafficTravelTimeInSeconds", total), delay = s.optInt("trafficDelayInSeconds", 0);
                            double ratio = normal > 0 ? (double) delay / normal : 0;
                            base = fmtDrive(Math.round(total / 60f));
                            color = ratio >= red ? "#FF7A6B" : ratio >= amber ? "#FFC24A" : "#7EE08A";
                        } else {
                            String url = String.format(Locale.US, "https://router.project-osrm.org/route/v1/driving/%f,%f;%f,%f?overview=false", from[1], from[0], ro, rl);
                            double secs = new JSONObject(get(url)).getJSONArray("routes").getJSONObject(0).getDouble("duration");
                            base = fmtDrive((int) Math.round(secs / 60));
                            color = "#FFFFFF";
                        }
                        any = true;
                    } catch (Exception ignored) { /* keep this resort's old drive time */ }
                }
                r.put("driveBase", base);
                r.put("drive", base + (r.optBoolean("flag", false) && !base.equals("Location off") ? " *" : ""));
                r.put("driveColor", color);
                Thread.sleep(250);
            } catch (Exception ignored) { }
        }

        if (any) {
            try {
                data.put("updated", System.currentTimeMillis());
                prefs.edit().putString("data", data.toString()).apply();
            } catch (Exception ignored) { }
        }
        return any;
    }
}

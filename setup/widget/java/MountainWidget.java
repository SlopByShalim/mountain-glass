package __PACKAGE__;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.util.Base64;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Home-screen widget: weather icon, temperature, resort logo + name on the left;
 * drive time and the top CDOT alert on the right.
 * Tap the left third: next of your picked resorts. Middle third: open the app.
 * Right third: refresh the data right here, without opening the app (see WidgetRefresher).
 * The app also sends fresh data (through WidgetBridgePlugin) every time it refreshes.
 */
public class MountainWidget extends AppWidgetProvider {
    static final String PREFS = "mountain_widget";
    static final String ACTION_NEXT = "__PACKAGE__.NEXT_RESORT";
    static final String ACTION_REFRESH = "__PACKAGE__.REFRESH";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) draw(context, manager, id);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_NEXT.equals(intent.getAction())) {
            SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            int count = resortCount(prefs);
            int next = count > 0 ? (prefs.getInt("index", 0) + 1) % count : 0;
            prefs.edit().putInt("index", next).apply();
            updateAll(context);
        } else if (ACTION_REFRESH.equals(intent.getAction())) {
            final Context app = context.getApplicationContext();
            final SharedPreferences prefs = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            long since = prefs.getLong("refreshingSince", 0);
            if (System.currentTimeMillis() - since < 60000) return;      // already refreshing
            prefs.edit().putLong("refreshingSince", System.currentTimeMillis()).apply();
            updateAll(app);                                               // shows "Refreshing…"
            final PendingResult pending = goAsync();                      // keep running after onReceive returns
            new Thread(() -> {
                boolean ok = false;
                try {
                    ok = WidgetRefresher.refresh(app);
                } catch (Exception ignored) {
                } finally {
                    prefs.edit().putLong("refreshingSince", 0).putString("status", ok ? "" : "Couldn't refresh").apply();
                    updateAll(app);
                    pending.finish();
                }
            }).start();
        }
    }

    /** Redraw every Mountain Glass widget on the home screen. */
    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, MountainWidget.class));
        for (int id : ids) draw(context, manager, id);
    }

    private static int resortCount(SharedPreferences prefs) {
        try {
            return new JSONObject(prefs.getString("data", "{}")).optJSONArray("resorts").length();
        } catch (Exception e) {
            return 0;
        }
    }

    private static Bitmap image(String dataUrl) {
        if (dataUrl == null || dataUrl.isEmpty()) return null;
        try {
            int comma = dataUrl.indexOf(',');
            byte[] bytes = Base64.decode(comma >= 0 ? dataUrl.substring(comma + 1) : dataUrl, Base64.DEFAULT);
            return BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (Exception e) {
            return null;
        }
    }

    private static void draw(Context context, AppWidgetManager manager, int widgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.mountain_widget);
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);

        // Left third -> next resort (a broadcast back to this widget)
        Intent next = new Intent(context, MountainWidget.class);
        next.setAction(ACTION_NEXT);
        PendingIntent nextTap = PendingIntent.getBroadcast(context, 1, next,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.tap_left, nextTap);

        // Right third -> refresh here, without opening the app
        Intent refresh = new Intent(context, MountainWidget.class);
        refresh.setAction(ACTION_REFRESH);
        PendingIntent refreshTap = PendingIntent.getBroadcast(context, 3, refresh,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.tap_right, refreshTap);

        // Middle third -> open the app
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (open != null) {
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent openTap = PendingIntent.getActivity(context, 2, open,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.tap_center, openTap);
        }

        try {
            JSONArray resorts = new JSONObject(prefs.getString("data", "{}")).getJSONArray("resorts");
            if (resorts.length() == 0) throw new Exception("no resorts yet");
            int index = prefs.getInt("index", 0) % resorts.length();
            JSONObject r = resorts.getJSONObject(index);

            views.setTextViewText(R.id.widget_temp, r.optString("temp", "--"));
            views.setTextViewText(R.id.widget_name, r.optString("name", ""));
            views.setTextViewText(R.id.widget_drive, r.optString("drive", "--"));
            boolean refreshing = System.currentTimeMillis() - prefs.getLong("refreshingSince", 0) < 60000;
            String status = prefs.getString("status", "");
            views.setTextViewText(R.id.widget_alert,
                    refreshing ? "Refreshing…" : !status.isEmpty() ? status : r.optString("alert", ""));
            try {
                views.setTextColor(R.id.widget_drive, Color.parseColor(r.optString("driveColor", "#FFFFFF")));
            } catch (Exception ignored) {
                views.setTextColor(R.id.widget_drive, Color.WHITE);
            }

            Bitmap icon = image(r.optString("icon", ""));
            if (icon != null) views.setImageViewBitmap(R.id.widget_icon, icon);
            Bitmap logo = image(r.optString("logo", ""));
            if (logo != null) {
                views.setImageViewBitmap(R.id.widget_logo, logo);
                views.setViewVisibility(R.id.widget_logo, View.VISIBLE);
            } else {
                views.setViewVisibility(R.id.widget_logo, View.GONE);
            }
        } catch (Exception e) {
            // Nothing from the app yet
            views.setTextViewText(R.id.widget_temp, "--");
            views.setTextViewText(R.id.widget_name, "Mountain Glass");
            views.setTextViewText(R.id.widget_drive, "");
            views.setTextViewText(R.id.widget_alert, "Open the app once to load");
            views.setViewVisibility(R.id.widget_logo, View.GONE);
        }
        manager.updateAppWidget(widgetId, views);
    }
}

package __PACKAGE__;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Lets the app hand the home-screen widget its latest data. Called from www/widget.js. */
@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        String data = call.getString("data", "");
        Context context = getContext();
        context.getSharedPreferences(MountainWidget.PREFS, Context.MODE_PRIVATE)
                .edit().putString("data", data).putString("status", "").apply();
        MountainWidget.updateAll(context);
        call.resolve();
    }
}

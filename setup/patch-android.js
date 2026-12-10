// Run once after "npx cap add android" (npm run android:add does it for you).
// Makes the app: turn with the phone (portrait or landscape, following the phone's Auto-rotate
// setting), full-screen (no status/navigation bars), keep the screen awake while it's open,
// draw behind a camera notch, and ask for location (drive times start from where the phone is).
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const cfg = JSON.parse(fs.readFileSync(path.join(root, "capacitor.config.json"), "utf8"));
const appId = cfg.appId;

// 1) Orientation
const manifestPath = path.join(root, "android", "app", "src", "main", "AndroidManifest.xml");
if (!fs.existsSync(manifestPath)) {
  console.error("Couldn't find android/app/src/main/AndroidManifest.xml. Run 'npx cap add android' first.");
  process.exit(1);
}
let manifest = fs.readFileSync(manifestPath, "utf8");
// "fullUser": turns between portrait and landscape as the phone turns, but only when the
// phone's own Auto-rotate setting is on (rotation lock keeps it where it is).
if (manifest.includes("android:screenOrientation")) {
  manifest = manifest.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="fullUser"');
} else {
  manifest = manifest.replace(/<activity(\s)/, '<activity android:screenOrientation="fullUser"$1');
}
fs.writeFileSync(manifestPath, manifest);
console.log("✓ The app turns with the phone (follows the phone's Auto-rotate setting)");

// 1b) Location permission, for "Beta features" (drive times from where the phone is)
manifest = fs.readFileSync(manifestPath, "utf8");
if (!manifest.includes("ACCESS_COARSE_LOCATION")) {
  manifest = manifest.replace("</manifest>",
    '    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n' +
    '    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n' +
    '    <uses-feature android:name="android.hardware.location.gps" android:required="false" />\n</manifest>');
  fs.writeFileSync(manifestPath, manifest);
  console.log("✓ Added location permission (drive times start from where the phone is)");
} else {
  console.log("• Location permission already added");
}

// 2) Full-screen + keep screen awake
const javaDir = path.join(root, "android", "app", "src", "main", "java", ...appId.split("."));
const activityPath = path.join(javaDir, "MainActivity.java");
const activity = `package ${appId};

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetBridgePlugin.class);   // lets the app send data to the home-screen widget
        super.onCreate(savedInstanceState);
        // The screen is drawn to a fixed design and scaled to the phone, so don't let the
        // phone's font-size setting enlarge the text on top of that (it made text spill out of cards)
        getBridge().getWebView().getSettings().setTextZoom(100);
        // Keep the screen on while the app is open (delete this line to let the phone sleep normally)
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // Draw into the camera-notch area too
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        hideSystemBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    // Hide the status and navigation bars; swipe from an edge to show them briefly.
    private void hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat c =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.hide(WindowInsetsCompat.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
`;
fs.mkdirSync(javaDir, { recursive: true });
fs.writeFileSync(activityPath, activity);
console.log("✓ Full-screen and keep-awake added (" + path.relative(root, activityPath) + ")");
// 3) Home-screen widget: copy its code + layout into the Android project and register it
const widgetSrc = path.join(__dirname, "widget");
const resDir = path.join(root, "android", "app", "src", "main", "res");
for (const f of fs.readdirSync(path.join(widgetSrc, "java"))) {
  const code = fs.readFileSync(path.join(widgetSrc, "java", f), "utf8").split("__PACKAGE__").join(appId);
  fs.writeFileSync(path.join(javaDir, f), code);
}
for (const sub of fs.readdirSync(path.join(widgetSrc, "res"))) {
  fs.mkdirSync(path.join(resDir, sub), { recursive: true });
  for (const f of fs.readdirSync(path.join(widgetSrc, "res", sub)))
    fs.copyFileSync(path.join(widgetSrc, "res", sub, f), path.join(resDir, sub, f));
}
manifest = fs.readFileSync(manifestPath, "utf8");
if (!manifest.includes(".MountainWidget")) {
  manifest = manifest.replace("</application>",
`    <receiver android:name=".MountainWidget" android:exported="false" android:label="Mountain Glass">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/mountain_widget_info" />
        </receiver>
    </application>`);
  fs.writeFileSync(manifestPath, manifest);
}
console.log("✓ Home-screen widget added (long-press the home screen → Widgets → Mountain Glass)");

console.log("Done. Next: npx cap sync android, then npx cap open android");

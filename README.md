# Mountain Glass for Android

> **New install from GitHub?** Follow sections 1–4 below. The app works without any keys; for live-traffic drive times and Colorado road alerts you'll add two free API keys, and the app's **welcome screen** walks you through getting them (section 3).

A phone weather-app style view of your ski resorts: temperature, drive time, 24-hour snowfall, the next hours, road alerts and the week ahead, over an animated mountain scene with a snowboarder. Drive times always start from **where the phone is**. It works upright or sideways.

It fetches everything on the phone itself (Open-Meteo weather, TomTom drive times, CDOT road alerts), so no server is needed.

---
<p>
<img width="216" height="468" alt="image" src="https://github.com/user-attachments/assets/a1a2a9c4-2317-44a5-aeb6-b0ae85ce4d4e" />
<img width="216" height="468" alt="image" src="https://github.com/user-attachments/assets/e59adf1f-0b1e-4b0a-9045-2d264dc3de39" />
<img width="216" height="468" alt="image" src="https://github.com/user-attachments/assets/1e72be2e-c6ad-40b5-9517-397719d6565a" />
</p>
<img width="468" height="216" alt="image" src="https://github.com/user-attachments/assets/0edf0b66-a062-4d40-8216-993b99c84155" />
<p><img width="216" height="468" alt="image" src="https://github.com/user-attachments/assets/458836c8-1965-498f-93a6-4bf57b2837f4" />
   <img width="216" height="468" alt="image" src="https://github.com/user-attachments/assets/5be49706-2397-4c14-938c-cbd979fe237d" />
</p>


## 1. Install the tools (one time)

1. **Node.js**: download the **LTS** version from nodejs.org and install with the defaults.
   Check it: open a new Command Prompt and run `node -v`. It should print a version number (v20 or newer).
2. **Android Studio**: download from developer.android.com/studio and install with the defaults.
   **Open it once** and click through the setup wizard ("Standard" setup). This downloads the Android SDK, which takes a while.

## 2. Create the Android project (one time)

1. **Get the code.** On the GitHub page, click the green **Code** button → **Download ZIP**, and unzip it somewhere easy, such as your Desktop. (Or, with Git installed: `git clone https://github.com/SlopByShalim/mountain-glass.git`.)
2. Open the `mountain-glass` folder in File Explorer, click the address bar, type `cmd` and press Enter.
3. Run these one at a time:
   ```
   npm install
   npm run android:add
   npx @capacitor/assets generate --android
   npx cap sync android
   npx cap open android
   ```
   * `npm install` downloads Capacitor, the toolkit that turns the web app into an Android app, and its clipboard plugin.
   * `npm run android:add` creates the `android` folder, then lets the app turn with the phone, makes it full-screen, keeps the screen awake, adds the location permission and installs the home-screen widget.
   * `npx @capacitor/assets generate --android` puts the Mountain Glass icon into the app (answer **y** if it asks to install the tool).
   * `npx cap open android` opens the project in Android Studio. **The first time, wait for the progress bar at the bottom ("Gradle sync") to finish.** It can take 5–10 minutes.

## 3. Get your free API keys

Weather, forecasts and drive times work without any keys. Two free keys add more:

| Key | What it adds | Without it |
|---|---|---|
| **TomTom** | Drive times with live traffic, colored green / amber / red by delay | Drive times without traffic |
| **CDOT (COtrip)** | Colorado road closures and chain laws (the alert cards and the * next to drive times) | No road alerts |

### The easy way: the welcome screen
The first time the app opens with no keys, it shows a **welcome screen**:
1. Tap **Get a key** next to TomTom. The website opens in your browser.
2. Sign in or register, find your key (see below) and **copy** it.
3. Switch back to Mountain Glass. It spots the copied key and fills it into the right box (or tap **Paste**). A check mark means the key works.
4. Do the same for CDOT.
5. Tap **Save keys**. Or tap **Skip for now** and add them later from the menu (bottom-left button) → **API keys**, which has the same **Get a key** and **Paste** buttons.

The app can't sign in to those sites for you (that would mean giving it your passwords), so the copy-and-come-back step is the one manual part.

### Getting the TomTom key
1. Go to **https://my.tomtom.com** and create a free account (confirm your email if asked).
2. Open the **API keys** (or **Keys**) section of your dashboard. New accounts usually already have a key; if not, create one.
3. Copy the key: a string of about 32 letters and numbers.

The free plan includes a daily allowance of requests that's plenty for personal use.

### Getting the CDOT key
1. Go to **https://manage-api.cotrip.org/login** and register for an account.
2. New accounts may need to be approved; watch for an email. This can take a little while, so it's fine to skip CDOT and add it later.
3. Sign in and copy your API key. It looks like `XXXXXXX-XXXXXXX-XXXXXXX-XXXXXXX`.

### Other ways to add or change keys
* **In the app, any time:** menu → **API keys**. Keys entered in the app are saved only on that phone.
* **Built into your own copy of the app (optional):** create a file `www/config.local.js` with these two lines and your keys between the quotes:
  ```js
  CONFIG.api_keys.tomtom = "your TomTom key";
  CONFIG.api_keys.cotrip = "your CDOT key";
  ```
  Then run `npx cap sync android` and rebuild. The app uses these keys automatically, so the welcome screen won't appear. `config.local.js` is in `.gitignore`, so it never gets uploaded to GitHub. Don't put your keys in `www/config.js`: that file *is* on GitHub.

## 4. Put it on your phone

**Option A: straight from Android Studio over USB (easiest for updates)**
1. On the phone, turn on developer mode: **Settings → About phone → tap "Build number" 7 times.**
2. **Settings → System → Developer options → turn on "USB debugging".** Menu names vary a little by phone brand.
3. Plug the phone into the PC and tap **Allow** on the phone's prompt.
4. In Android Studio, pick your phone in the device dropdown at the top, then click the green **▶ Run** button.

**Option B: build an APK file and copy it over**
1. In Android Studio: **Build → Build App Bundle(s) / APK(s) → Build APK(s).**
2. Click **"locate"** in the popup. The file is `android\app\build\outputs\apk\debug\app-debug.apk`.
3. Copy it to the phone (USB, Google Drive, email to yourself), tap it, and allow "install unknown apps" when asked.

Either way, the app appears as **Mountain Glass** in your app drawer. It installs separately from Mountain Report, so you can keep both.

## 5. Using the app

* **First launch without keys:** the welcome screen helps you get and enter your two free API keys (see section 3). Tap **Skip for now** if you'd rather do it later.
* **It opens on the overview:** a card for each resort, road alerts rotating along the top (tap to see the next), and the time and date at the bottom.
* **See a resort:** tap its card, or swipe left. Keep swiping to go through the resorts in the same order as the overview. The dots at the top show where you are.
* **Back to the overview:** tap the resort's name at the top of its page, or swipe back.
* **Directions:** on a resort's page, tap the drive time (the small diamond arrow next to it shows it's tappable). The app asks "Open Google Maps?" first; tap **Open Maps** for driving directions from where you are to the resort, or **Cancel** (or tap outside the box) to stay.
* **A day's forecast on weather.com:** on a resort's page, tap any day in the week list (Today onward). The app asks "Open weather.com?" first, then opens weather.com's 10-day forecast for that resort with that day expanded. No account needed.
* **Hourly row:** tap it (or the small button under it) to switch between chance of precipitation and snowfall per hour.
* **Driving alert card:** rotates by itself; tap it to see the next alert.
* **Turning the phone:** sideways shows everything on one screen; upright stacks it top to bottom (scroll down on a resort page for the alerts and the week). It follows your phone's **Auto-rotate** setting: with rotation locked, the app stays as it is.
* **Location:** the first time, Android asks for location permission. Tap **Allow** (while using the app is enough). If location is off, drive times say "Turn on location", and everything else still works. Your position is checked again every time drive times refresh (every 10 minutes).
* **Refresh button (bottom-right):** fetches everything now.
* **Menu button (bottom-left):** tap to open, tap again to close.
  * **Mountains:** pick up to 6 resorts from the EPIC and IKON lists (each split by region; US resorts only). Your picks show as chips at the top; tap ✕ to remove one. Tap **Done** to apply. The overview and swipe order follow the order you picked them.
  * **API keys:** replace the TomTom or CDOT key on this phone. **Use built-in key** puts the original back. The line under each key says which one is in use and whether it's working.

The sky follows the time of day (night, morning, day, evening, from the resorts' sunrise and sunset), snow falls on the page of any resort where it's snowing, and the snowboarder changes pose with the time of day and every 20 minutes.

## Home-screen widget

A 4×1 widget like the phone's weather widget: weather icon, temperature, and the resort's logo and name on the left; drive time (colored like in the app) and the top road alert on the right.

* **Add it:** long-press an empty spot on the home screen → **Widgets** → **Mountain Glass** → drag it onto the screen. You can stretch it wider.
* **Tap the left third** to switch to the next of your picked mountains (same order as the app).
* **Tap the middle third** to open the app.
* **Tap the right third** to refresh right there, without opening the app: the bottom line says "Refreshing…" for a few seconds, then everything updates (weather, drive times and road alerts for all your mountains). If there's no signal it says "Couldn't refresh" and keeps the last data.
* **The app also updates it** every time the app refreshes. Right after installing, open the app once so the widget knows your mountains and keys.
* **Drive times from the widget** start from the phone's last known position, or the last place the app saw you if Android doesn't share it with a widget.

## 6. Changing settings or logos

| To change | Edit |
|---|---|
| Units, refresh times, 24-hour clock | `www/config.js` |
| Your own built-in API keys (optional, never uploaded) | `www/config.local.js` (see section 3) |
| The list of resorts you can pick (position, forecast elevation, Colorado roads to watch) | `www/catalog.js` |
| Logos | put files in `www/logos/`, named exactly like the resort's `name` in `catalog.js` (`Vail.png`, `Copper Mountain.svg`, `Hidden Valley PA.png`, …). No file = a pin icon. |
| The app icon | `assets/` (see section 7) |
| The look | `www/glass.js` (snowboarder poses are near the top) and `www/glass.css` |
| The widget's look | `setup/widget/res/layout/mountain_widget.xml` (layout, text sizes) and `setup/widget/res/drawable/widget_bg.xml` (colors, roundness); after editing, run `npm run android:patch` |

After any change, update the app:
```
npx cap sync android
```
Then click **▶ Run** in Android Studio again, or rebuild the APK.

## 7. The app icon

Mountain Glass comes with its own icon (a frosted-glass badge with mountains, a moon and a snowflake). The files are in the `assets` folder:

| File | What it is |
|---|---|
| `assets/icon-foreground.png` | The badge, on a transparent background (1024×1024) |
| `assets/icon-background.png` | The night-sky background (1024×1024) |
| `assets/icon-only.png` | Both combined, for older phones |
| `assets/icon-source/*.svg` | The editable originals |

**To put the icon into the Android app** (once after installing, and again whenever the icon files change):
```
npx @capacitor/assets generate --android
npx cap sync android
```
Then click **▶ Run**. If the phone still shows the old icon, uninstall the app and run it again (some launchers remember icons).

**To use your own icon instead:** replace the three PNGs with your own 1024×1024 images and run the two commands above. Modern Android crops icons into circles, squircles and other shapes, so keep the important part of `icon-foreground.png` inside the middle ~60% of the canvas.

## How it works

* **Road alerts come from CDOT, so they only cover Colorado roads.** Resorts in other states still get weather and drive times; their alert card just says there's nothing reported (for Utah, Wyoming, Montana and New Mexico it still watches the Colorado part of the drive, e.g. I-70 or I-25).
* `www/data.js` fetches the weather (including the 24-hour and 8-day forecast) for each resort, finds the phone's location, then asks TomTom for drive times from there and filters CDOT road alerts to the roads between you and each resort.
* `www/glass.js` draws the screen. The one-line outlook at the top of each resort's cards ("Snow tapering by 1 AM. 2" more by morning…") is written by the app from the forecast numbers.
* **Last good data is saved on the phone**, so it shows the most recent picture immediately when opened, even with no signal.
* **It only updates while it's open.** Android pauses apps in the background, which saves battery.

## Good to know

* Keys in `www/config.local.js` are built into the app, so don't share an APK built with that file. Keys entered in the app itself are saved only on that phone.
* Weather data: Open-Meteo.com (CC BY 4.0). Drive times: TomTom. Road alerts: CDOT COtrip.

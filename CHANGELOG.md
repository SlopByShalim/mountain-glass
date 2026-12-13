# Changelog

All notable changes to Mountain Glass are listed here, newest first.
Version numbers follow `MAJOR.MINOR.PATCH`. They stay below 1.0 while the app is still changing quickly.

## [0.5.0] - 2026-12-13

### Added
- **Tap a day for weather.com:** on a resort's page, tap any day in the week list (Today onward) to open weather.com's 10-day forecast for that resort, with that day expanded. It asks first, like the Maps directions. No account or key needed: the link uses the resort's coordinates and the number of days from today.

### Changed
- The "Open Google Maps?" box is now a shared "leave the app?" box used by both the directions and the weather.com links.

## [0.4.2] - 2026-12-10

### Fixed
- A fresh copy from GitHub opened to a blank screen unless `www/config.example.js` was first copied to `www/config.js`. `www/config.js` (with blank keys) is now part of the repository, so new installs build as-is and open to the welcome screen.

### Changed
- Removed `www/config.example.js`.
- Optional built-in keys now go in `www/config.local.js` (two lines, never uploaded) instead of `www/config.js`, which is now public. README updated.
- README setup steps now include the command that adds the app icon.

## [0.4.1] - 2026-12-10

### Added
- **App icon**: a frosted-glass badge with mountains, a moon and a snowflake on the night-sky background, matching the app's cards. Files in `assets/` (`icon-foreground.png`, `icon-background.png`, `icon-only.png`) with editable SVG originals in `assets/icon-source/`. Run `npx @capacitor/assets generate --android` to put it into the Android project.

### Changed
- README: section 7 now covers the app icon (the files, the command, and how to swap in your own).

## [0.4.0] - 2026-12-10

### Added
- **Welcome screen** on first launch when the app has no API keys. **Get a key** opens my.tomtom.com or the CDOT COtrip API site; after you copy a key there and come back, the app fills it in from the clipboard (or tap **Paste**) and checks that it works. **Save keys** to finish, or **Skip for now** and add them later.
- `www/onboarding.js`: the welcome screen, plus shared key tools (clipboard, key check).
- **API keys** panel: **Paste** and **Get a key** buttons, a check that each key works, and it fills in a copied key when you come back from the website.
- `@capacitor/clipboard` plugin, so the app can read a copied key (run `npm install` after updating).

### Changed
- README: new **Get your free API keys** section (the welcome screen, where to find each key on the TomTom and CDOT sites, and other ways to add them). Setup now starts from the GitHub download and includes creating `www/config.js` from `config.example.js`. Keys in `config.js` are optional.

## [0.3.0] - 2026-12-09

### Added
- **Home-screen widget** (4×1), styled like the phone's weather widget. It shows the weather icon, temperature, and the resort's logo and name on the left, and the drive time and top road alert on the right. Tap the left third to switch mountains, the middle to open the app, and the right to refresh in place.
- Native widget code in `setup/widget/` (`MountainWidget`, `WidgetRefresher`, `WidgetBridgePlugin`, layout and background). `npm run android:patch` copies it into the Android project.
- `www/widget.js`: sends the widget fresh data every time the app refreshes.
- **Directions**: tap a resort's drive time to open Google Maps directions from where you are, after a confirmation.

### Changed
- Glass styling and resort pages updated for the directions button.
- `data.js` saves data and the last known location for the widget to use.

## [0.2.0] - 2026-12-09

### Added
- **Menu** (bottom-left button) with two sections:
  - **Mountains**: pick up to 6 resorts from the EPIC and IKON lists (US only, grouped by region). Your picks set the overview and swipe order.
  - **API keys**: replace the TomTom or CDOT key on the phone, or switch back to the built-in key, with a status line for each.
- `www/catalog.js`: the full list of resorts you can pick, with location, forecast elevation and Colorado roads to watch.
- A pin icon for resorts that don't have a logo file.

### Changed
- Resorts are no longer fixed in `config.js`. They're picked in the app.
- Road alerts for resorts outside Colorado still watch the Colorado part of the drive (e.g. I-70, I-25).

## [0.1.0] - 2026-12-09

### Added
- First standalone version of Mountain Glass: a frosted-glass, weather-app style view of six resorts (Breckenridge, Copper, Keystone, Winter Park, Eldora, Steamboat) over an animated mountain scene with a snowboarder.
- Temperature, drive time, 24-hour snowfall, the next hours, road alerts and the week ahead for each resort.
- Drive times always start from the phone's current location (location permission is added by `setup/patch-android.js`).
- Works upright or sideways, full-screen, and keeps the screen awake.
- Resort logos in `www/logos/`.

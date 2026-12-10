# Changelog

All notable changes to Mountain Glass are listed here, newest first.
Version numbers follow `MAJOR.MINOR.PATCH`. They stay below 1.0 while the app is still changing quickly.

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

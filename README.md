# Televishome

A modern, fluid, ambient launcher for **Android TV** and **Google TV** built around a procedural **Bento UI**, real-time **glass tiles** visual engines, tactile squircle **app icons**, and an optional companion phone remote.

<p align="center">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-5b5bd6?style=flat-square"></a>
  <img alt="Platform: Android TV | Google TV" src="https://img.shields.io/badge/Platform-Android%20TV%20%7C%20Google%20TV-34a853?style=flat-square">
  <img alt="Package: com.smyk.televishome" src="https://img.shields.io/badge/App%20ID-com.smyk.televishome-1a73e8?style=flat-square">
  <img alt="UI: Bento Ambient" src="https://img.shields.io/badge/UI-Bento%20Ambient-ff6d00?style=flat-square">
  <img alt="Upstream: Seagey/couch-tv" src="https://img.shields.io/badge/Forked%20from-Seagey%2Fcouch--tv-6e7681?style=flat-square">
</p>

<p align="center">
  <img src="docs/screens/bento-gradients-sunset.png" alt="Televishome — Gradients Sunset Theme" width="100%">
</p>

---

## Origin & Relationship to Couch TV

**Televishome** (`smyks/televishome`, package `com.smyk.televishome`) originated as a fork of **[Couch TV](https://github.com/Seagey/couch-tv)** by **Seagey**.

While preserving Couch TV's zero-tracker privacy philosophy, Android TV native WebView host, optional Python bridge (`bridge/`), and React mobile remote (`remote/`), Televishome refines the focus around Android TV / Google TV and introduces a custom, dependency-free **Ambient Bento** visual architecture:

* **Refocused Core**: Android TV (`tv-home/android/`) and the Bento Web UI (`tv-home/web/`) are first-class citizens; legacy and experimental smart-TV platform ports (webOS, Tizen, Roku, Fire Vega, VIDAA, Philips, Panasonic, VIZIO, Apple TV, TiVo, On-TV, Sync) are archived under [`extras/`](extras/).
* **New Visual Identity**: Replaces legacy static photo scenes with procedural HTML5 Canvas 2D **glass tiles** engines (`bento-diffusion.js` and `bento-koi.js`), a centered **Unbounded** rolling-digit clock stage, color-extracted Continue Watching cards, top-right HDMI input pills, and a full-bleed squircle app dock.
* **Standalone & Local-First**: Runs completely offline on the TV with no always-on server required (see [`NO-BRIDGE.md`](NO-BRIDGE.md)), or optionally pairs with `bridge/` for Watch Next cross-app syncing, AI show search, and phone remote control.

---

## Screenshots

### Ambient Bento Themes

| Gradients — Sunset (`17:00–18:30`) | Gradients — Afternoon (`12:00–15:00`) |
|---|---|
| ![Gradients Sunset](docs/screens/bento-gradients-sunset.png) | ![Gradients Afternoon](docs/screens/bento-gradients-afternoon.png) |

| Gradients — Night (`22:00–04:00`) | Koi Pond — Daytime (`08:00–16:30`) |
|---|---|
| ![Gradients Night](docs/screens/bento-gradients-night.png) | ![Koi Pond](docs/screens/bento-koi-pond.png) |

### Settings & Companion Remote

| Home Settings (`Looks and themes`) | Companion Phone Remote (`remote/`) |
|---|---|
| ![Home Settings](docs/screens/bento-settings.png) | ![Phone Remote](docs/screens/phone-remote.png) |

---

## Themes & Visual Styles

Switch themes live in **Home settings → Looks and themes → Theme** (or preview via URL parameters in local browser preview).

### 1. Gradients (`bento-diffusion.js`)

A procedural atmospheric diffusion engine rendered across a full-bleed rounded **glass tiles** matrix (`~68px` tiles with frosted bevel highlights, subtle SVG tactile noise grain, and perceptual linear-gamma color interpolation).

* **10 Diurnal Atmospheric Presets**: Automatically transitions across the day based on local time:
  * `PRE-DAWN` (`04:00–05:30`) — Deep midnight indigo & cool blue highlights
  * `SUNRISE` (`05:30–07:00`) — Lavender haze, rose pink, and warm peach glow
  * `EARLY MORNING` (`07:00–09:00`) — Fresh sky blue and pale cream warmth
  * `LATE MORNING` (`09:00–12:00`) — Bright azure and crisp white-cyan
  * `AFTERNOON` (`12:00–15:00`) — Vibrant cerulean, turquoise, and saturated cyan
  * `LATE AFTERNOON` (`15:00–17:00`) — Cool steel blue meeting golden amber
  * `SUNSET` (`17:00–18:30`) — Deep plum, coral magenta, and glowing tangerine
  * `TWILIGHT` (`18:30–19:30`) — Ethereal violet-indigo and soft rose
  * `EVENING` (`19:30–22:00`) — Deep electric cobalt blue
  * `NIGHT` (`22:00–04:00`) — Moonlit navy with a soft slate-blue glow
* **Quantile Palette Balancing**: Dynamically computes scalar field quantiles (`base`, `mid`, `accent`, `highlight`, `glow`) so gradients stay rich and legible behind white typography without banding.

### 2. Koi Pond (`bento-koi.js`)

An autonomous 30 FPS aquatic simulation rendered across a high-density micro **glass tiles** grid (`13px` target tiles with frosted specular edges and optical fish bloom).

* **20-Node Kinematic Spine**: Backward inverse kinematics with angle-stiffness clamping, natural swimming undulation, hydrodynamic body profiles, and turn-banking falcate pectoral fins.
* **2.5D Directional Lighting**: Specular dorsal ridges, shaded flanks, anatomical eye cavities, and soft cast shadows over the pond bed.
* **Authentic Kohaku Varieties**: Features `Kohaku Scarlet` and `Kohaku Orange` koi on porcelain/pearl-white bases with organic pattern variation.
* **24-Hour Diurnal Water & Caustics**: Smoothly shifts water depth tones, caustic light streaks, and specular reflections from midnight indigo to bright midday cerulean and golden-hour dusk (`WATER_PRESETS`).
* **Interactive Ripples**: Supports dynamic water ripple emission (`BentoTheme.emitRipple`).

### 3. Bento Layout & UI Style (`bento.css`, `bento.js`)

* **Ambient Clock Stage**: Centered wide light-weight **Unbounded** (`weight: 200`) clock with rolling vertical digit animations, stacked `AM`/`PM` shoulder (or `24h` mode), uppercase date, and Open-Meteo location weather readout.
* **Top-Right Input Pills & Gear**: Frosted glass capsules for connected HDMI/CEC inputs—automatically identifying devices such as `PS4`/`PS5` (with PlayStation icon) and `eARC` soundbars—paired with a quick Settings button.
* **Continue Watching Shelf**: Horizontal cards (`23rem × 6.5rem`) with left-aligned artwork, hardware-blurred dominant-color ambient bleed (`--card-color`), multi-stop gradient masking into title/episode metadata, and a bright luminous focus ring.
* **Squircle App Dock**: Full-bleed dark-gradient floor with `1:1` squircle (`1.375rem` radius) **app icons**, subtle 18%-opacity inverted floor reflections, luminous focus scaling (`1.14×`), and lifted chevron reorder mode (`Move`).
* **Bento Ambient Mode**: After 2 minutes of inactivity on the home screen, the top controls and bottom dock glide out of view, leaving a full-screen ambient canvas and centered clock (`Press Up to continue`).

---

## Core Features

* **Standalone Android TV Host (`com.smyk.televishome`)**:
  * Launches Android TV Leanback and standard apps, opens system settings/inputs, and reads Watch Next channels natively.
  * **CrashGuard**: Boot-loop protection that temporarily yields to the stock launcher if repeated startup crashes occur.
  * **Home Button & Device Integration**: Optional `KeyWatch`, `FireWatch` (Fire TV), and `TclPlaceholderInput` helpers to keep Televishome as your default home screen.
  * **Release Update Checker**: Checks GitHub Releases (`smyks/televishome`) directly from **Home settings → About**.
* **Smart Idle & OLED Burn-In Protection**:
  * Configurable idle timers for both the home screen and paused playback (`OLED Ambient Clock` with periodic pixel-shift steps, `Screen off`, or `Turn TV off`), plus configurable Quiet Hours.
* **Procedural Web Audio Soundscapes (`soundscape.js`)**:
  * Pure client-side synthesized ambient audio (`Rain`, `Fireplace`, `Ocean Waves`, `Brown Noise`) with adjustable volume and optional fade-out synced to the sleep timer.
* **Now Playing & Ambient Music Screen (`spotify-player.js`)**:
  * Full-screen album art view with ambient backlight glow, vinyl visual, animated waveform, progress bar, and remote playback controls.
* **Kids Mode (`kids.js`)**:
  * Salted SHA-256 PIN-protected profiles that restrict the home screen to curated shows and parent-approved apps.
* **Custom Cards (`cards.js`)**:
  * Load up to 8 sanitized JSON cards on the Continue Watching row with custom titles, subtitles, values, artwork, and `https://` or Android package actions.
* **Smart Home & Doorbell (`smarthome.js`, `HomeAssistant.kt`, `Doorbell.kt`)**:
  * Optional Home Assistant integration for room/scene controls and live doorbell notifications.
* **Multi-Language & RTL Support (`i18n.js`)**:
  * Built-in localization for 13 languages: English (`en`), Spanish (`es`, `es-MX`), Italian (`it`), German (`de`), French (`fr`), Turkish (`tr`), Serbian (`sr-Latn-RS`), Polish (`pl`), Dutch (`nl`), Czech (`cs`), Hebrew (`he`, full RTL), and Brazilian Portuguese (`pt`).
* **Optional Bridge & Phone Remote (`bridge/`, `remote/`)**:
  * Connect the lightweight Python daemon on your LAN for unified Watch Next history, cross-app deep-linking, and a mobile-friendly React PWA remote (`remote/`).

---

## Project Structure

```text
televishome/
├── tv-home/
│   ├── android/          # Native Android TV host (Kotlin, WebView, Leanback, com.smyk.televishome)
│   ├── web/              # Dependency-free ES6+ Bento frontend (HTML, CSS, Canvas 2D engines)
│   ├── tools/            # ADB helper scripts (apply.sh, survey-tv.py, tvadb.py)
│   └── tvs/              # Per-TV home configuration templates
├── bridge/               # Optional Python local network bridge & API
├── remote/               # Optional React mobile phone remote PWA
├── scripts/              # Build, local preview server, and ADB check scripts
│   ├── build-apk.ps1     # Build dist/televishome.apk on Windows
│   ├── build-apk.sh      # Build dist/televishome.apk on Linux/macOS
│   ├── serve.ps1         # Local static preview server (Windows)
│   └── serve.sh          # Local static preview server (Linux/macOS)
├── tests/                # Node.js UI tests & Python bridge/integration tests
├── extras/               # Archived Couch TV ports & experimental platforms (webOS, Tizen, Roku, etc.)
└── docs/                 # Setup, configuration, performance standards, and screenshots
```

---

## Building & Installing

### Prerequisites
* **JDK 17** or **JDK 21**
* **Android SDK** (Platform `android-34`, Build Tools `34.0.0`)

### Build the APK

**Windows (PowerShell):**
```powershell
.\scripts\build-apk.ps1
```

**Linux / macOS:**
```bash
chmod +x scripts/build-apk.sh
./scripts/build-apk.sh
```

The release APK is output to `dist/televishome.apk` (with a compatibility copy at `dist/couch-tv-home.apk`).

### Install on Android TV / Google TV via ADB

1. On your TV, go to **Settings → System / Device Preferences → About** and click **Build** 7 times to enable **Developer Options**.
2. Enable **USB debugging** (and **Network / Wireless debugging** if available).
3. Connect and install from your computer:
   ```bash
   adb connect <tv-ip-address>:5555
   adb install -r dist/televishome.apk
   ```

---

## Local Web Preview & Theme Testing

You can preview and test the entire launcher UI in any desktop browser without an Android TV or Python bridge using `?mock=1`:

```powershell
# Windows
.\scripts\serve.ps1 -Port 8080

# Linux / macOS
./scripts/serve.sh 8080
```

Then open any of the preview URLs below:

| Preview | URL |
|---|---|
| Default (auto time of day) | `http://localhost:8080/tv-home/web/?mock=1` |
| Gradients — Sunset | `http://localhost:8080/tv-home/web/?mock=1&theme=gradients&phase=sunset` |
| Gradients — Night | `http://localhost:8080/tv-home/web/?mock=1&theme=gradients&phase=night` |
| Gradients — Specific Preset & Time | `http://localhost:8080/tv-home/web/?mock=1&theme=gradients&preset=afternoon&time=14:30` |
| Koi Pond | `http://localhost:8080/tv-home/web/?mock=1&theme=koi&phase=day` |
| Kids Mode (PIN: `1234`) | `http://localhost:8080/tv-home/web/?mock=1&kids=1` |
| Custom Cards | `http://localhost:8080/tv-home/web/?mock=1&cards=1` |

**Available `?preset=` keys for Gradients**: `predawn`, `sunrise`, `early_morning`, `late_morning`, `afternoon`, `late_afternoon`, `sunset`, `twilight`, `evening`, `night`.

---

## Running Tests

Run the Bento UI and theme unit tests with Node.js:

```bash
node tests/test_dock_centering.js
node tests/test_theme_koi.js
node tests/test_start_focus.js
node tests/test_custom_cards.js
node tests/test_bento_ambient.js
node tests/test_bento_clock_position.js
node tests/test_bento_clock_scrolling.js
node tests/test_settings_order_and_menu.js
node tests/test_soundscape_settings.js
node tests/test_app_icon_fallback.js
```

---

## Attribution & License

**Televishome** is developed by **smyk** and originated as a fork of **[Seagey/couch-tv](https://github.com/Seagey/couch-tv)** by **Seagey**.

* **Original Couch TV architecture, bridge protocol, remote, and native TV integrations**: Copyright (c) 2026 Seagey (MIT License).
* **Televishome Bento UI, Gradients & Koi Pond engines, squircle dock, and standalone rebranding**: Copyright (c) 2026 smyk (MIT License).

See [LICENSE](LICENSE) for full license text.

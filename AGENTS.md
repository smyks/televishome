# Televishome: Agent Guidelines

## 1. Project Overview
* **Application**: Televishome (Android TV Launcher)
* **Namespace**: `com.smyk.televishome`
* **Architecture**:
  * Native Host: `tv-home/android/` (WebView wrapper, Leanback intents, system key watch)
  * Web Frontend: `tv-home/web/` (Bento UI, Bento Diffusion, Bento Koi, D-pad navigation)
  * Optional Bridge: `bridge/` (Python companion) & `remote/` (React phone remote)
  * Experimental Ports: `extras/`

## 2. Key Commands
* **Build Android APK**:
  * Windows: `.\scripts\build-apk.ps1`
  * Linux/macOS: `./scripts/build-apk.sh`
* **Run Web Preview**:
  * Windows: `.\scripts\serve.ps1 -Port 8080`
  * Linux/macOS: `./scripts/serve.sh 8080`
* **Run Tests**:
  * `node tests/test_dock_centering.js`
  * `node tests/test_theme_koi.js`
  * `node tests/test_start_focus.js`
  * `node tests/test_custom_cards.js`

## 3. Conventions
* Keep `tv-home/web` dependency-free (vanilla ES6+, no npm dependencies in web runtime).
* Preserve MIT attribution to Seagey (original Couch TV) in documentation and releases.

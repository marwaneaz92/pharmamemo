# PharmaMemo – Medicine Memory
Offline Android app (HTML/CSS/JS + Capacitor) to memorize medicine trade names and find them physically in the pharmacy.
Data is stored locally in IndexedDB (photos included). No account, no internet. English + Arabic (RTL), light/dark mode.

## Build the APK with GitHub (easiest)
1. Create a new GitHub repository and upload everything in this folder.
2. Open the **Actions** tab → **Build PharmaMemo APK** → **Run workflow** (it also runs on every push to `main`).
3. When it finishes, open the run and download **PharmaMemo-APK** → `app-debug.apk`.
4. Copy the APK to your phone and install it (allow "install unknown apps").

## Build locally (Node 20, JDK 17, Android SDK)
```
npm install
npm test
npm run build:web
npx cap add android
npx capacitor-assets generate --android
npx cap sync android
cd android && ./gradlew assembleDebug
```
APK: `android/app/build/outputs/apk/debug/app-debug.apk`
Camera permission: add `<uses-permission android:name="android.permission.CAMERA" />` to `android/app/src/main/AndroidManifest.xml` (the workflow does this automatically).

## How to use
- **Add Medicine**: only the trade name is required. Duplicates are blocked.
- **Daily Review**: pick 10/20/30/50/All, then *Start* (due medicines) or *Random Review* (any medicine). Only the name is shown. ✓ found, ✕ not found, ? forgot location. Order is shuffled every session.
- **Spaced repetition**: new → due now · ✕ → next session · ? → tomorrow · ✓ → 3, 7, 14, then 30 days. Three ✓ in a row = memorized.
- **Settings → Backup**: export JSON, ZIP with photos, or restore. Restoring merges and never deletes existing data.

## Project layout
`www/` app · `assets/` icon + splash sources (`scripts/make-icons.py` regenerates them) · `test-srs.js` repetition tests (root-level for reliable GitHub Actions execution) · `.github/workflows/build-apk.yml` CI.

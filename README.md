# Habits

A small habit tracker, notes, day planner, workouts and recipe book for Android, built with Capacitor and Vite. Data stays on the phone.

## Build the APK on GitHub (no Android Studio)

1. Push the contents of this folder to the root of a GitHub repository, including the hidden `.github` folder.
2. Open **Actions**, then the latest **Build APK** run.
3. Download `habits-apk`, unzip it, and install `app-debug.apk` on your phone.

## Build on a computer

Needs Node 22.12+, JDK 21 and Android Studio with the Android 16 (API 36) SDK.

```sh
npm install
npm run sync   # build the web app and copy it into android/
npm run open   # open in Android Studio, then press Run
```

`npm run apk` builds from the command line (macOS and Linux). `npm run dev` runs it in a browser, `npm test` runs the logic tests.

## Where things are

- `public/recipes.html`: the recipe book. Replace this file to update it; edits made in the app are kept
- `src/pages.js`: type styles that match the recipe page to Home
- `src/notes.js`: the Thoughts and Life list tabs on Home
- `src/planner.js`, `src/plan.js`: the day planner. `STOP` in `plan.js` sets when office starts
- `src/plans.js`: your three workout days
- `src/library.js`: the exercise library and YouTube links
- `src/workout.js`, `src/burn.js`: the workout screen and calorie estimate
- `src/core.js`: dates, streaks and ordering
- `src/main.js`: screens and actions
- `src/store.js`: saving, through Capacitor Preferences
- `src/style.css`: colours and layout, with the palette at the top
- `capacitor.config.json`: app name and ID

## Before publishing

Change `com.dailyhabits.app` to an ID you own, in `capacitor.config.json`, `android/app/build.gradle`, `android/app/src/main/res/values/strings.xml` and the `MainActivity.java` package. Sign releases with your own private key; `android/app/debug.keystore` is only for testing.

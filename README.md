# Flip Clock

Installable web app: clock, study (Pomodoro) timer, timer, stopwatch, countdown and alarm.
Plain HTML, CSS and JavaScript. No build step.

## Publish
1. Create a new repository on GitHub.
2. Choose "Add file > Upload files", drag in everything inside this folder (including the `fonts` and `icons` folders), and commit.
3. On Netlify: "Add new project > Import an existing project > GitHub", pick the repository.
4. Leave the build command empty, set the publish directory to `.`, and deploy.

## Install
- PC (Chrome): install icon in the address bar.
- Android (Chrome): menu > Install app / Add to Home screen.
- iPhone: Share > Add to Home Screen.

Then open Settings in the app and press "Send test notification".

## Background and notifications
- Timers use timestamps, so they stay accurate after being minimised.
- Notifications work while the app is open or minimised.
- They do not work once the app is fully closed. Phones may also suspend it to save battery.
  Delivery while closed needs web push with a server, which is not included.
- The mini window needs picture-in-picture support. Without it, an in-app bubble is shown.

## Updating
After changing any file, bump `CACHE` in `sw.js` (v1 to v2) so devices fetch the new version.
Reopen the app twice if the old one still shows.

## Shortcuts
Space: start/pause. F: full screen. M: mini window.

## Font
Apple devices use the system font; others use Inter (SIL Open Font License, `fonts/LICENSE.txt`).

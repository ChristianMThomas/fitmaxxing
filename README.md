# Fitmaxxing

An iPhone gym app with daily missions, ranks and penalties. It has three physiques so far: Scholar Warrior (4 day split), Lightning Hunter (3 day split) and Precision Soldier (4 day split). Players pick their workout days on the Home calendar. Rest days are optional and never open a penalty. A browser window 1024px wide or more gets a desktop dashboard with a side menu, for checking progress at home.

- `npm install`, then `npm start` to run it, or `npm run web` for the browser
- `npm test` checks the game rules, `npm run typecheck` checks the types
- `npm run build:web` makes one shareable page at `web-preview/index.html`
- `npm run desktop` opens that page in its own window with Microsoft Edge, building it first if it's missing. Use `npm run desktop -- --build` to rebuild after a change. Desktop progress is saved on that computer only and doesn't show the phone's progress yet.
- On Windows, install [Node.js](https://nodejs.org), then double-click `Install Fitmaxxing.cmd` once. It sets everything up and puts a Fitmaxxing shortcut on the desktop. If you move this folder, run it again. `Fitmaxxing.cmd` does the same as `npm run desktop`
- `scripts/discord.mjs` shows "Playing Fitmaxxing" and the logo on Discord while that window is open. The logo comes from the App Icon of the Fitmaxxing app in the Discord Developer Portal.

| Where | What |
| --- | --- |
| `src/data/physiques/` | One file per physique: week, exercises, sets, muscles and written steps |
| `src/data/moves.ts` | Exercises shared by more than one physique |
| `src/game/engine.ts` | XP, levels, streaks, penalties and ranks |
| `src/ui/media.ts` | Muscle maps and form clips |
| `src/screens/` | One file per screen |

**Adding a physique:** copy a file in `src/data/physiques/`, add its id to `PhysiqueId`, and list it in `index.ts`. A picture in `CHARACTERS` is optional. Without one, the app draws a body outline.

**Adding a form clip:** put `name.mp4` and a first-frame `name.jpg` in `assets/clips/`, add them to `ClipKey` and `CLIPS`, then set `clip` on the exercise. Only add clips whose form has been checked.

Progress is saved on the device. Players can log in with Apple on iPhone to also save it to Supabase (`src/lib/auth.ts`, `src/game/account.ts`, `supabase/`). The browser version has no login. There is no Apple Health yet. The Saira font is under the Open Font License (`assets/fonts/OFL.txt`).

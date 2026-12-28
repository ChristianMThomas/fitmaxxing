# Fitmaxxing

An iPhone gym app with daily missions, ranks and penalties. It has three physiques so far: Scholar Warrior (4 day split), Lightning Hunter (3 day split) and Precision Soldier (4 day split). Players pick their workout days on the Home calendar. Rest days are optional and never open a penalty.

- `npm install`, then `npm start` to run it, or `npm run web` for the browser
- `npm test` checks the game rules, `npm run typecheck` checks the types
- `npm run build:web` makes one shareable page at `web-preview/index.html`

| Where | What |
| --- | --- |
| `src/data/physiques/` | One file per physique: week, exercises, sets, muscles and written steps |
| `src/data/moves.ts` | Exercises shared by more than one physique |
| `src/game/engine.ts` | XP, levels, streaks, penalties and ranks |
| `src/ui/media.ts` | Muscle maps and form clips |
| `src/screens/` | One file per screen |

**Adding a physique:** copy a file in `src/data/physiques/`, add its id to `PhysiqueId`, and list it in `index.ts`. A picture in `CHARACTERS` is optional. Without one, the app draws a body outline.

**Adding a form clip:** put `name.mp4` and a first-frame `name.jpg` in `assets/clips/`, add them to `ClipKey` and `CLIPS`, then set `clip` on the exercise. Only add clips whose form has been checked.

Progress is saved on the device. Players can log in with Apple on iPhone to also save it to Supabase (`src/lib/auth.ts`, `src/game/account.ts`, `supabase/`). The browser version has no login. On iPhone, players can connect Apple Health to count steps (`src/lib/steps.ts`). It only reads steps, the count is never saved to the account, and it needs a real build because Expo Go doesn't include it. The Saira font is under the Open Font License (`assets/fonts/OFL.txt`).

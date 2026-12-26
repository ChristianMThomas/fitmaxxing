# Fitmaxxing

An iPhone gym app with daily missions, ranks and penalties. This first version has one physique, Scholar Warrior, with its 4 day split.

- `npm install`, then `npm start` to run it, or `npm run web` for the browser
- `npm test` checks the game rules, `npm run typecheck` checks the types
- `npm run build:web` makes one shareable page at `web-preview/index.html`

| Where | What |
| --- | --- |
| `src/data/plan.ts` | The split: exercises, sets, reps, muscles and written steps |
| `src/game/engine.ts` | XP, levels, streaks, penalties and ranks |
| `src/ui/media.ts` | Muscle maps and form clips |
| `src/screens/` | One file per screen |

**Adding a form clip:** put `name.mp4` and a first-frame `name.jpg` in `assets/clips/`, add them to `ClipKey` and `CLIPS`, then set `clip` on the exercise. Only add clips whose form has been checked.

Progress is saved on the device. Players can log in with Apple on iPhone to also save it to Supabase (`src/lib/auth.ts`, `src/game/account.ts`, `supabase/`). The browser version has no login. There is no Apple Health yet. The Saira font is under the Open Font License (`assets/fonts/OFL.txt`).

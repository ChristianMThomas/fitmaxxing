# Fitmaxxing

An iPhone gym app with daily missions, ranks and penalties. It has three physiques so far: Scholar Warrior (4 day split), Lightning Hunter (3 day split) and Precision Soldier (4 day split). Players pick their workout days on the Home calendar. Rest days are optional and never open a penalty. A browser window 1024px wide or more gets a desktop dashboard with a side menu, for checking progress at home.

## Put Fitmaxxing on your computer

There's no download page yet, so for now you get the app from this repo. You need a Windows PC and about 10 minutes the first time.

1. Install [Git](https://git-scm.com/downloads) and the LTS version of [Node.js](https://nodejs.org) (22.13 or newer). Microsoft Edge is needed too, and Windows already has it.
2. Open Command Prompt from the Start menu and run these lines. They download the app to your user folder and open that folder:

   ```bat
   cd %USERPROFILE%
   git clone https://github.com/ChristianMThomas/fitmaxxing.git
   cd fitmaxxing
   explorer .
   ```

3. Double-click **Install Fitmaxxing**. If Windows shows a security warning, that's because the file came from the internet. The first run takes a few minutes.

Fitmaxxing opens when it's done, and there's now a shortcut on your desktop. Use that from now on. If the Discord desktop app is running, your status shows "Playing Fitmaxxing".

**To update:** close Fitmaxxing, then run this in Command Prompt. It keeps your progress.

```bat
cd %USERPROFILE%\fitmaxxing
git pull
npm ci
npm run desktop -- --build
```

**On a Mac or Linux:** clone it the same way, then run `npm ci` and `npm run desktop`. It prints the page to open in your browser. There's no shortcut or Discord status there.

**If something goes wrong**

| Problem | Fix |
| --- | --- |
| It says Fitmaxxing needs Node.js, but you just installed it | Restart your computer, then run the installer again |
| The download stopped partway | Delete the `node_modules` folder, then run the installer again |
| The shortcut stopped working | You probably moved the folder. Run the installer again from its new place |
| Discord doesn't show the status | Open the app from the shortcut, and check that activity sharing is on in Discord's settings |

Your progress is saved in Edge on that computer. Clearing Edge's browsing data can erase it, and it doesn't sync with the iPhone app yet.

## Work on the code

- `npm install`, then `npm start` to run it, or `npm run web` for the browser
- `npm test` checks the game rules, `npm run typecheck` checks the types
- `npm run build:web` makes one shareable page at `web-preview/index.html`
- `npm run desktop` opens that page in its own window with Microsoft Edge, building it first if it's missing. Use `npm run desktop -- --build` to rebuild after a change. Desktop progress is saved on that computer only and doesn't show the phone's progress yet.
- `Install Fitmaxxing.cmd` installs the packages if they're missing, makes the desktop shortcut and opens the app. `Fitmaxxing.cmd` does the same as `npm run desktop`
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

Progress is saved on the device. Players can log in with Apple on iPhone to also save it to Supabase (`src/lib/auth.ts`, `src/game/account.ts`, `supabase/`). The browser version has no login. On iPhone, players can connect Apple Health to count steps (`src/lib/steps.ts`). It only reads steps, the count is never saved to the account, and it needs a real build because Expo Go doesn't include it. The Saira font is under the Open Font License (`assets/fonts/OFL.txt`).

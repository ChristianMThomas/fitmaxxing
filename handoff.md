# Handoff
Updated: 2026-12-28. Branch: `main`.

### Goal
Ship Fitmaxxing on the App Store with an optional account, so players can save progress, log out and delete their account from the Profile tab. The iPhone app is the main product. The desktop version is the web build in its own Edge window.

### Current State
Guest play, the Profile tab, Apple login, saving to Supabase, the two-saves choice and log out are built. The desktop version, Coach Kettle logo, Discord status, Windows installer and Apple Health steps are merged into `main`. All 83 tests, the type check, the web build and the iOS bundle pass.

The first iPhone build (`preview`, build 1, from `6cd1df9`) finished on 2026-12-28 and is installed on Christian's iPhone. Apple is turned on in Supabase.

Not tested yet: Apple login and Apple Health on the iPhone. So far both have only run with fakes. The Windows installer has not been tried on a brand new PC. Delete account, the privacy policy and email login are not started.

### Branches left
- `scholar-warrior-range`: Scholar Warrior at 5'9" to 6'0", 170 to 185 lb and 2,600 calories. Pull request #1
- `app-store-plans`: App Store plans and Claude agent files. The iPhone build steps are in `docs/app-store/5-iphone-test.md`

### Files
- `src/game/account.ts`: `GameStore`, which holds the game, login, log out, upload and step counting logic
- `src/game/sync.ts`, `src/game/cloud.ts`: which copy wins, and the Supabase requests
- `src/game/store.tsx`: React wrapper, with the new-day tick and autosave timers
- `src/lib/auth.ts`, `src/lib/steps.ts` (iPhone); the `.web.ts` versions turn login and steps off on web
- `src/ui/AppleHealth.tsx`: the step count and the "Connect Apple Health" button
- `src/screens/Account.tsx`, `src/screens/Profile.tsx`, `src/screens/Opening.tsx`, `src/Main.tsx`: account screens and where they open from
- `src/screens/Desktop.tsx`: the desktop dashboard, shown from 1024px wide
- `scripts/desktop.mjs`, `scripts/discord.mjs`, `Install Fitmaxxing.cmd`, `Fitmaxxing.cmd`: the desktop version
- `supabase/migrations/`: the `saves` table, applied to the live us-east-1 project
- `eas.json`: `preview` (test build) and `production` profiles

### Failed
- Creating a second Supabase project: the free plan allows 2 active projects, so the first (Oregon) one was deleted
- `supabase db push` without `--remote`: it targets a local database that is not running
- Testing Apple login in a browser: not possible, it is iPhone only. Expo Go is a poor test too, because its Apple tokens belong to Expo Go; do not add Expo Go to Supabase's Client IDs
- Apple Health in Expo Go: not included there, it needs a real build
- Lint: the project has no lint setup. `npx @expo/agent-cli lint` installs ESLint and edits `package.json` by itself, then reports 47 errors, nearly all in older code
- `npm audit fix --force`: it would downgrade Expo and `react-native-svg`. The 7 warnings come from their own packages

### Next Step
Test Apple login and Apple Health on the iPhone, with the checklist in `docs/app-store/5-iphone-test.md` on `app-store-plans`.

Code changes need a new build to reach the phone: `npx eas-cli@latest build --platform ios --profile preview`. It can ask for the Apple sign-in, so Christian runs it. If Apple says the Developer Program agreement changed, the account holder has to accept it at developer.apple.com/account first.

### After That
1. Delete account: a Supabase server function that deletes the user and revokes Apple access. It needs Apple's own token, so send `authorizationCode` from `src/lib/auth.ts` to the server at login, and it needs a Sign in with Apple key from the Apple Developer site, stored only as a server secret. Required before App Store release.
2. Privacy policy and help links on the Account screen, plus the rest of the App Store plans.
3. Review and merge `scholar-warrior-range`.
4. Email login with a one-time code, which needs an email sending service.
5. Wrap the desktop version in Electron, so people get a normal download without Git or Node.js.
6. Idea: change Coach Kettle's face in the app, defeated on a penalty and hyped on a rank up.

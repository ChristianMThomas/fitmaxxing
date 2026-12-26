# Handoff
Updated: 2026-12-26. Branch: `profile-tab` (not merged, no PR yet).

### Goal
Ship Fitmaxxing on the App Store with an optional account, so players can save progress, log out and delete their account from the Profile tab.

### Current State
Guest play, the Profile tab, Apple login, saving to Supabase, the two-saves choice and log out are built. All 56 tests pass and the iOS bundle exports. Login has only been run with fakes: never with real Apple login, on an iPhone, or as a logged-in user on the live database. Delete account, the privacy policy and email login are not started.

### Files
- `src/game/account.ts`: `GameStore`, which holds the game, login, log out and upload logic
- `src/game/sync.ts`, `src/game/cloud.ts`: which copy wins, and the Supabase requests
- `src/game/store.tsx`: React wrapper, with the new-day tick and autosave timers
- `src/lib/auth.ts` (iPhone), `src/lib/auth.web.ts` (no login on web)
- `src/screens/Account.tsx`: login, account, log out, logged out and choose-a-save screens
- `src/screens/Profile.tsx`, `src/screens/Opening.tsx`, `src/Main.tsx`: where those screens open from
- `src/ui/AppleButton.tsx`, `src/ui/AppleButton.web.tsx`
- `supabase/migrations/`: the `saves` table, applied to the live us-east-1 project
- `eas.json`: `preview` (test build) and `production` profiles
- `tests/account.test.ts`, `tests/sync.test.ts`, `tests/database.test.ts`

### Changes
- Turn Status into Profile, with edit stats, pause and a typed erase confirmation; tabs are Home, Workout, Physique, Profile
- Add the `saves` table: owner-only access, a revision number, deleted with the account
- Add sync rules: ask when both copies changed; days passing by themselves do not count as a change
- Add Apple login, autosave, log out and the choice between two saves
- Record the first full security audit in `.security-baseline.md`

### Failed
- Creating a second Supabase project: the free plan allows 2 active projects, so the first (Oregon) one was deleted
- `supabase db push` without `--remote`: it targets a local database that is not running
- Testing Apple login in a browser: not possible, it is iPhone only. Expo Go is a poor test too, because its Apple tokens belong to Expo Go; do not add Expo Go to Supabase's Client IDs
- Lint: never run, the project has no lint setup

### Next Step
Test Apple login on a real iPhone: turn on Apple in Supabase with Client ID `com.christianmthomas.fitmaxxing`, then run `npx eas-cli@latest device:create` and `npx eas-cli@latest build --platform ios --profile preview`.

### After That
1. Delete account: a Supabase server function that deletes the user and revokes Apple access. It needs Apple's own token, so send `authorizationCode` from `src/lib/auth.ts` to the server at login, and it needs a Sign in with Apple key from the Apple Developer site, stored only as a server secret. Required before App Store release.
2. Privacy policy and help links on the Account screen.
3. Email login with a one-time code, which needs an email sending service.

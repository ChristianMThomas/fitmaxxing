# Fitmaxxing: Agent Design

## Summary
Expo (SDK 58) gym app for iOS and web. No AI features. Progress is saved on the device, and to Supabase for players who log in with Apple. This file only routes coding work.

## Session Routing
Last updated: 2026-12-25

Sensitive areas (always Opus):
- `src/game/store.tsx`, `src/game/account.ts`: load, save and clear all user progress (AsyncStorage key `fitmaxxing.v1`)
- `src/game/sync.ts`, `src/game/cloud.ts`, `src/lib/auth.ts`: login, and which copy of the progress wins
- The `State` type and `version` in `src/game/engine.ts`: saves are at version 3. `migrate` upgrades versions 1 and 2, and an unknown version is replaced by a new game, so shape changes need a new step in `migrate`
- `app.json`: bundle ID and store settings
- `supabase/`: tables and access rules. Never edit a migration that has been applied; add a new one
- `scripts/build-web.mjs`

Checks (what proves work is done):
- Test: `npm test`   Build: `npm run build:web`   Types: `npm run typecheck`
- Lint: `npx @expo/agent-cli lint`, required by `AGENTS.md` (verify: no lint config or script in the repo)
- iOS: `npx @expo/agent-cli smoke --ios` (verify: iOS simulators need a Mac)
- Manual: open the changed screen with `npm run web`
- Tests cover the game rules and the database access rules, not screens
- Database: `npx supabase db push --remote --dry-run`, then ask before applying to the live project

Conventions workers must follow:
- `AGENTS.md`: look up Expo docs with `npx @expo/agent-cli docs:search <query>` before using any Expo or React Native API
- Add packages only with `npx @expo/agent-cli install <package>`
- Game rules go in `src/game/engine.ts` with tests in `tests/engine.test.ts`; plan data in `src/data/physiques/`; one file per screen in `src/screens/`
- Reuse `src/ui/kit.tsx` and `src/ui/theme.ts`
- TypeScript strict mode
- Only add form clips whose form has been checked

Context sources:
- `AGENTS.md`, `README.md`; `handoff.md` at the repo root when one exists

Off-limits for every worker:
- `supabase db push`, commits, pushes, deleting files, secrets, production config

## Open Questions
- `AGENTS.md` says to use Expo Router with routes in `src/app/`, but the app switches screens by state in `src/Main.tsx` and `expo-router` is not installed. Until decided, follow the existing code.

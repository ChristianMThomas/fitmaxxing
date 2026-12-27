# Fitmaxxing: project notes for the agents

Fitmaxxing is an iPhone gym app with daily missions, XP and ranks. Players pick a target physique and follow its weekly workout plan.

Decisions and current state live in [`handoff.md`](../handoff.md) at the top of the repo. If this file and `handoff.md` disagree, `handoff.md` is right. The current job list is [`app-store/MAIN-PLAN.md`](app-store/MAIN-PLAN.md), which stands in for `docs/HANDOFF.md` and `docs/00-START-HERE.md`. Those two files don't exist here, so skip them.

## Rules for the agents

- **Read first:** `AGENTS.md` and `AGENT-DESIGN.md`, then your own plan. Don't work outside the files your plan lists.
- **Stack:** Expo SDK 58, React Native, TypeScript in strict mode. Supabase for login and saved progress.
- **Commands:** `npm install`, `npm test`, `npm run typecheck`, `npm run web`.
- **Navigation:** screens switch by state in `src/Main.tsx`. Ignore the Expo Router advice in `AGENTS.md`, because the app doesn't use it.
- **Platform:** iPhone only. The browser version is for testing and has no login.
- **Look:** dark and glowing blue, red only for danger. Reuse `src/ui/kit.tsx` and `src/ui/theme.ts`. Don't add new colors or fonts.
- **Code style:** follow the code around you. Game rules go in `src/game/engine.ts` with tests.
- **Wording:** plain, short sentences.
- **Off limits without Christian's yes:** deploying anything, `supabase db push`, setting secrets, changing live data, turning on the public website, commits, pushes, and submitting to Apple.
- **Never write down:** keys, passwords, sign-in codes, phone numbers, home addresses or personal emails. This repo is public.
- **Original work:** don't mention shows, characters or other apps in code, pages or store text.

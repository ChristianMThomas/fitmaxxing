# App Store fixes: the main plan

Written December 27, 2026 against commit `53604c6`. Open this file first. It links to one plan per fix, and each plan goes to one agent.

**Goal:** finish the five fixes that must be done before Fitmaxxing goes to Apple.

## How to run it

1. Get this branch, start a new one for the work, and open Claude Code as the lead agent:

   ```
   git fetch origin
   git switch app-store-plans
   git switch -c app-store-fixes
   npm install
   claude --agent master
   ```

2. Paste this:

   ```
   Read docs/PROJECT.md and docs/app-store/MAIN-PLAN.md. Run the plans in the order it gives, one agent per plan. Ask me before anything marked "Christian".
   ```

The lead agent hands out the plans, checks the results and comes back to you with questions.

## The five plans

| Plan | Agent | What it does | Status |
| --- | --- | --- | --- |
| [1. Unfinished labels](1-unfinished-labels.md) | `interface-builder` | Removes "Video coming" and other "not done yet" text | Not started |
| [2. Privacy policy](2-privacy-policy.md) | `launch-manager` | Writes the privacy policy page | Not started |
| [3. Account deletion](3-account-deletion.md) | `backend-builder` | Lets players delete their account inside the app | Not started |
| [4. Support page](4-support-page.md) | `interface-builder` | Makes the support page and links both pages in the app | Not started |
| [5. iPhone test](5-iphone-test.md) | `tester`, then Christian | Makes a build and tests it on a real iPhone | Not started |

The lead agent updates the Status column.

## Order, so agents don't overwrite each other

**Round 1, at the same time:** plans 1, 2 and 3, plus part A of plan 5 (checks only, it changes nothing). None of these share a file.

**Apple Health steps.** Automatic steps are built on the branch `apple-health-steps`, which isn't merged yet (checked December 28, 2026). It changes `src/screens/Workout.tsx`, `src/game/account.ts` and `src/Main.tsx`, which plans 1 and 3 also change.
- Before round 1, ask Christian whether steps go in this release. If yes, merge that branch into the working branch first, so nothing has to be fixed twice.
- To tell if it's in, look for `@kingstinct/react-native-healthkit` in `package.json`. Plans 1, 2, 3 and 5 say what changes when it is.
- If it gets merged after plan 2 is done, update the privacy policy before any build goes to Apple.

**Round 2, after plan 3 is done:** plan 4. It edits `src/screens/Account.tsx`, which plan 3 also edits, and it uses the page style for the policy from plan 2.

**Round 3, checks:** `security-reviewer` reviews plans 3 and 4. `tester` runs the tests and goes through every "Done when" list. Problems go back to the agent that built it.

**Round 4, Christian:** deploy, then test on the iPhone (plan 5, parts B to D).

| File | Plan that may change it |
| --- | --- |
| `src/screens/Workout.tsx`, `src/screens/Setup.tsx`, `src/game/engine.ts`, `src/data/physiques/index.ts`, `src/data/types.ts` | 1 |
| `site/privacy.html` | 2 |
| `supabase/`, `src/lib/auth.ts`, `src/lib/auth.web.ts`, `src/game/account.ts`, `src/Main.tsx`, `tests/`, `tsconfig.json`, `.gitignore`, new `src/screens/DeleteAccount.tsx` | 3 |
| `src/screens/Account.tsx` | 3 first, then 4 |
| `src/screens/Profile.tsx`, new `src/links.ts`, other files in `site/`, `.github/workflows/site.yml` | 4 |
| This file | The lead agent |

In round 1, a type check or test can fail because another agent is halfway through an edit. Run both again once the round is finished before treating it as a bug.

**Notes for the lead agent**
- Run plan 2 with the Sonnet model instead of the agent's usual Haiku. A privacy policy has to match the code exactly.
- `interface-builder` is used twice, for plans 1 and 4. Start a fresh one each time.
- You can't run commands, so ask `tester` to run them.

## What only Christian can do

**Needed before round 1 finishes**
- [x] **Support email: support@spidrstudios.com.** Confirmed by Christian on December 27, 2026, with no "e" in Spidr. Agents can use it now, but the inbox doesn't exist yet.
- [x] **Minimum age: 18.** Decided by Christian on December 27, 2026. Set the App Store age rating to 18+ to match when filling in the store page.
- [x] **Name on the policy: Spidr Studios.** Given by Christian on December 27, 2026.
- [ ] **Registering Spidr Studios.** In progress. See [Moving to Spidr Studios](#moving-to-spidr-studios). Never write anyone's legal name in this public repo unless Christian says to.

**Can start today**
- [ ] The Apple account steps in [plan 5, part B](5-iphone-test.md#part-b-christian-the-apple-account).
- [ ] Get the domain `spidrstudios.com`, if you don't own it yet. If it's taken, stop and pick another address before anything goes online.
- [ ] Set up the support@spidrstudios.com inbox. Send it a test email from another account, and reply to it.

**After the checks pass**
- [ ] Check that the support inbox works. The website, the privacy policy and the app must not go live before it does.
- [ ] Say yes to putting the website online (plan 4).
- [ ] Say yes to deploying account deletion (plan 3).
- [ ] Save the work: ask a normal Claude Code session to commit it and open a pull request.

## Moving to Spidr Studios

Registration is in progress as of December 27, 2026. Checked against Apple's pages the same day. This assumes the Apple account is an individual one, which plan 5, part B checks.

**Until it is registered**
- iPhone test builds and TestFlight can go ahead on the current account.
- The App Store seller name is the account holder's legal name. [Apple doesn't offer another developer name](https://developer.apple.com/help/app-store-connect/create-an-app-record/set-your-developer-name) on an individual account.
- The policy can say Spidr Studios. Apple's policy rule doesn't ask for an owner's name, but privacy laws in some places expect the responsible person or company to be named. Before a public launch, either finish the registration or have Christian decide whether to add a legal name.

**Once it is registered (Christian)**
- [ ] Have a legal entity, such as an LLC or corporation. [Apple doesn't accept a trade name or DBA](https://developer.apple.com/programs/enroll/).
- [ ] Get a [D-U-N-S Number](https://developer.apple.com/support/D-U-N-S/) for it. It's a free business ID number that Apple uses to check companies.
- [ ] Have a working public website and a work email on the studio's own domain. Apple refuses social media links and nearly empty pages, so don't count on the GitHub support page for this.
- [ ] [Ask Apple to change the membership](https://developer.apple.com/help/account/membership/updating-your-account-information/) from individual to organization. A founder or cofounder has to ask, and Apple may want business documents.
- [ ] Use the exact registered name in the policy, then check the seller name on the store page.

To keep a legal name off the store page, wait for Apple to finish this change before the public release.

## Finished when

- [ ] All five plans say Done, with their "Done when" lists checked
- [ ] `npm test` and `npm run typecheck` pass
- [ ] `security-reviewer` has no serious problem left open
- [ ] No `_HERE` placeholder is left in the repo, apart from these plans
- [ ] Christian has finished the iPhone checklist on a build that includes every fix

This finishes the must-fix list. It doesn't cover the riskier items in the App Store rejection checklist, such as the health warning, or the store page itself.

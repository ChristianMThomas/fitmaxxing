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
- [ ] **Support email.** Pick an address that can be public. A new one just for the app is best. Agents use `SUPPORT_EMAIL_HERE` until then.
- [x] **Minimum age: 18.** Decided by Christian on December 27, 2026. Set the App Store age rating to 18+ to match when filling in the store page.
- [x] **Name on the policy: Spidr Studios.** Given by Christian on December 27, 2026.
- [ ] **Is Spidr Studios a registered company?** If it isn't, the policy may also need the name of the person responsible. Never write anyone's legal name in this public repo unless Christian says to. The App Store shows an individual account holder's legal name as the seller. Showing a company name there needs an organization account, and [Apple doesn't accept trade names or DBAs for one](https://developer.apple.com/programs/enroll/).

**Can start today**
- [ ] The Apple account steps in [plan 5, part B](5-iphone-test.md#part-b-christian-the-apple-account).

**After the checks pass**
- [ ] Say yes to putting the website online (plan 4).
- [ ] Say yes to deploying account deletion (plan 3).
- [ ] Save the work: ask a normal Claude Code session to commit it and open a pull request.

## Finished when

- [ ] All five plans say Done, with their "Done when" lists checked
- [ ] `npm test` and `npm run typecheck` pass
- [ ] `security-reviewer` has no serious problem left open
- [ ] No `_HERE` placeholder is left in the repo, apart from these plans
- [ ] Christian has finished the iPhone checklist on a build that includes every fix

This finishes the must-fix list. It doesn't cover the riskier items in the App Store rejection checklist, such as the health warning, or the store page itself.

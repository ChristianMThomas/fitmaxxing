# Plan 2: write the privacy policy

**Agent:** `launch-manager`, run with Sonnet. **Round:** 1. **Depends on:** nothing. Plan 4 puts it online and links it in the app.

## Why

Apple requires a privacy policy link on the store page and inside the app ([guideline 5.1.1(i)](https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage)). There isn't one yet.

## Files you may change

Only `site/privacy.html` (new).

## Read first

The policy must match the code, so check each fact yourself:
- `src/game/engine.ts`, the `State` and `Stats` types: everything in a save
- `src/lib/auth.ts`: what Apple login asks for
- `src/game/account.ts` and `supabase/migrations/`: what is sent and stored
- `package.json`: outside code. There are no ads or analytics today
- `src/lib/steps.ts`, if it exists: what is read from Apple Health
- [Plan 3](3-account-deletion.md): how deletion will work

## What the page must say

1. **Who runs the app** and how to reach them. Use the name Spidr Studios and the email support@spidrstudios.com. Don't call it a company or LLC, and don't add a person's legal name, unless Christian says to.
2. **Without an account:** everything stays on the phone, and we can't see it.
3. **With an account, what we store:** email from Apple (it may be a private relay address), account ID, player name, height, weight, age, lifting experience, chosen physique, workouts and missions, XP, rank and streak.
4. **Why:** to log the player in, save progress and move it to another phone. Nothing else.
5. **Who else handles it:** Supabase stores it for us, on servers in the United States. Apple handles the login. Say that Supabase must protect the data to the same standard as this policy.
6. **What we don't do:** no ads, no tracking, no selling data.
7. **How long we keep it:** until the player deletes the account.
8. **Deleting it:** Profile, Account, Delete account. Also explain how to withdraw consent, and that people can write to the support email.
9. **Age:** the app is for people 18 and over. Decided by Christian on December 27, 2026.
10. **Security:** sent over an encrypted connection, and each account can only open its own save.
11. **Rights:** people can ask to see, correct or delete their data, wherever they live.
12. **Changes:** how people will hear about updates, and the date of this version.

## Rules

- Plain words and short sections. No copied legal template.
- Don't promise anything the code doesn't do. If you can't confirm a fact, such as whether Supabase keeps backups on our plan, put it in your report as a question.
- Don't mention photos or friends. They aren't built. The policy gets updated when they are.
- **Apple Health:** If `package.json` lists `@kingstinct/react-native-healthkit`, the policy must cover it. Otherwise, leave it out. Check each point against `src/lib/steps.ts` and `src/game/account.ts`:
  - with permission, the app reads the step count from Apple Health, and nothing else. It never writes to Apple Health;
  - it's used only to tick the 10,000 steps mission;
  - the count stays on the iPhone. For players with an account, only the finished mission and the progress it earns are saved;
  - it's never used for ads, marketing or data mining, and never shared or sold ([guidelines 5.1.2(vi) and 5.1.3](https://developer.apple.com/app-store/review/guidelines/#health-and-health-research));
  - players can turn access off in the Health app, and tick steps by hand instead.
- One simple HTML page that works on a phone. Dark background, readable text, no scripts, no outside fonts, no cookies. Put the styles in a `<style>` tag.
- This is a careful draft, not legal advice. Say so in your report, not on the page.

## Done when

- [ ] All 12 points are covered, and each data item was checked against the code
- [ ] Apple Health is covered if the steps feature is in, and not mentioned if it isn't
- [ ] It reads well on a phone
- [ ] No placeholders are left
- [ ] The report lists every open question for Christian

# Plan 4: support page, and links in the app

**Agent:** `interface-builder`. **Round:** 2. **Depends on:** plan 2 (the policy page) and plan 3 (it edits `Account.tsx` first).

## Why

Apple requires a support link that leads to real contact details, and an easy way to reach us in the app ([guideline 1.5](https://developer.apple.com/app-store/review/guidelines/#developer-information)). The privacy policy must be linked in the app too.

## Files you may change

- New: `site/index.html`, `site/support.html`, `src/links.ts`, `.github/workflows/site.yml`
- Existing: `src/screens/Profile.tsx`, `src/screens/Account.tsx` (the `LoginScreen` part only)

## Steps

1. **`site/support.html`:** match the look of `site/privacy.html`. Include:
   - the support email, support@spidrstudios.com, as a link;
   - short answers: how to save progress, how to log out, how to delete an account, how to pause when sick or hurt, and what to do if login fails;
   - a link to the privacy policy.
2. **`site/index.html`:** one line about the app and links to both pages. Don't say the app is on the App Store yet.
3. **`src/links.ts`:**

   ```ts
   const SITE = 'https://christianmthomas.github.io/fitmaxxing';
   export const PRIVACY_URL = `${SITE}/privacy.html`;
   export const SUPPORT_URL = `${SITE}/support.html`;
   ```

4. **`src/screens/Profile.tsx`:** add two rows, "Help and contact" and "Privacy policy". They must show for guests too. Open them with `Linking.openURL`, and show a short message if the page can't open.
5. **`src/screens/Account.tsx`, `LoginScreen`:** add a small "Privacy policy" link under the text that lists what gets saved.
6. **`.github/workflows/site.yml`:** publish the `site/` folder, and only that folder, to GitHub Pages. Run it by hand or when `site/` changes on `main`. Check GitHub's current guide for the action versions.

Don't publish from `docs/`. These plans live there and shouldn't become web pages.

## Christian's part, to put it online

1. Get the `spidrstudios.com` domain if you don't own it, set up support@spidrstudios.com, and check that it receives mail and can reply. Do this before the website goes online.
2. Read both pages and say yes.
3. In the GitHub repo, open Settings, Pages, and set Source to **GitHub Actions**.
4. Merge the work into `main`, then open both links on a phone.
5. GitHub shows the site's address on that Pages screen. If it differs from the one in `src/links.ts`, fix `src/links.ts` before the TestFlight build.

Free GitHub Pages needs a public repo. If the repo goes private again, both links stop working, and Apple would treat that as a broken link.

## Done when

- [ ] Both pages read well on a phone, and their links work
- [ ] Profile shows both rows, logged in and as a guest
- [ ] The login screen links to the policy
- [ ] A screen reader reads each row as a link or button
- [ ] No placeholder is left once Christian has given the email and name
- [ ] `npm test` and `npm run typecheck` pass

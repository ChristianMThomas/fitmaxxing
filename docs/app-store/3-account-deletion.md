# Plan 3: let players delete their account

**Agent:** `backend-builder`. **Round:** 1. **Depends on:** nothing to build it. Going live needs Christian's Apple key (below).

## Why

An app with accounts must let people delete them inside the app ([Apple's rules](https://developer.apple.com/support/offering-account-deletion-in-your-app/)). "Erase my progress" isn't enough, because the login and email stay. Apps that use Apple login should also cancel it with Apple.

## Files you may change

- New: `supabase/functions/delete-account/`, `src/screens/DeleteAccount.tsx`
- Existing: `supabase/config.jsonc`, `src/lib/auth.ts`, `src/lib/auth.web.ts`, `src/game/account.ts`, `src/screens/Account.tsx`, `src/Main.tsx`, `tests/`, `tsconfig.json`, `.gitignore`

No database change is needed. The `saves` row already goes away with the account (`on delete cascade`).

## How it should work

1. Player opens Profile, Account, **Delete account**.
2. A red screen says what gets deleted: login, email, stats, rank, XP and streak, for good. Buttons: "Delete my account" and "Keep my account".
3. Apple's login sheet opens, to confirm it's them and get a fresh code.
4. The app sends that code to the `delete-account` function.
5. The function deletes the account and cancels the Apple login.
6. The app clears the phone and shows "Your account is deleted".

Asking for a fresh code replaces the idea in `handoff.md` of saving Apple's token at login. This way we never store Apple tokens. The code works once and lasts five minutes.

## Server: `delete-account`

- Accept `POST` from a logged-in user only. Keep `verify_jwt = true`. Take the user ID from the checked login token, never from the request.
- Body: `{ "code": string | null }`. Reject anything else, and very long codes.
- **With a code:**
  1. Trade it at `https://appleid.apple.com/auth/token` for tokens.
  2. Check that the Apple ID in the reply (`sub`) belongs to this user's Apple identity in Supabase. If not, stop and delete nothing.
  3. Delete the user with the Supabase admin client. "Already gone" counts as success, so a retry is safe.
  4. Revoke the refresh token at `https://appleid.apple.com/auth/revoke`. Try again once if it fails.
- **Without a code**, or if Apple can't be reached: still delete the account. Apple says deletion must go ahead anyway.
- Reply `{ "deleted": true, "appleUnlinked": true | false }`.
- Set time limits on calls to Apple. Never log codes, tokens, emails or keys.
- Apple's client secret is a short-lived ES256 token signed with the private key. Follow Apple's [client secret guide](https://developer.apple.com/documentation/accountorganizationaldatasharing/creating-a-client-secret), and see [token revocation](https://developer.apple.com/documentation/signinwithapplerestapi/revoke-tokens) and [TN3194](https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple).
- Secrets: `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`. The client ID is `com.christianmthomas.fitmaxxing`. Supabase provides its own keys to the function.
- Read Supabase's current guide on [securing functions](https://supabase.com/docs/guides/functions/auth) first. Its `auth: 'user'` helper refuses logins signed the old way (HS256), so note in your report that this must be checked on the live project.
- Put the logic in a plain file without Deno imports, with the network calls passed in, so `npm test` can test it.
- Add `supabase/functions/.env` to `.gitignore`. Keep Deno code out of the app's type check if it causes errors.

## App

- **`src/lib/auth.ts`:** add `deleteAccount()`. If the player closes Apple's sheet, nothing is deleted. If the sheet fails for another reason, send `code: null`.
- **`src/game/account.ts`:** add a `deleteAccount` method.
  - Stop saving while it runs, so an autosave can't clash with it.
  - If `package.json` lists `@kingstinct/react-native-healthkit`, `tick()` is async and reads steps, and `GameStore.open` takes a steps source as its fourth argument. A step reading that finishes during or after deletion must not bring old progress back. Add a test for that.
  - On success, clear the phone the way `logOut` does, but go to the opening instead of the logged out screen.
  - On failure, change nothing and let the player try again.
- **`src/screens/DeleteAccount.tsx`:** the confirm, working, failed and finished screens. If `appleUnlinked` is false, the finished screen explains how to remove Fitmaxxing by hand in iPhone Settings, under the Apple Account's Sign in with Apple list.
- **`src/screens/Account.tsx`:** add the "Delete account" button under "Log out".
- The finished screen must still show after the game resets, so `src/Main.tsx` has to know about it.

## Tests

- [ ] Success clears the phone and removes the save
- [ ] Closing Apple's sheet changes nothing
- [ ] Offline or a server error changes nothing, and trying again works
- [ ] An autosave during deletion can't bring anything back
- [ ] A code from a different Apple Account is refused, and nothing is deleted
- [ ] No code still deletes, and reports `appleUnlinked: false`
- [ ] A failed revoke still deletes, and reports `appleUnlinked: false`
- [ ] A second request after success is safe

## Christian's part, to go live

The agent doesn't do these. List them in your report when the code is ready.

1. In the Apple Developer site, under Keys, create a key with **Sign in with Apple** turned on for `com.christianmthomas.fitmaxxing`. Download the `.p8` file. Apple lets you download it only once, so keep it somewhere safe and never in this repo.
2. In the Supabase dashboard, under Edge Functions, Secrets, add `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY` (the text inside the file).
3. Deploy: `npx supabase functions deploy delete-account`

## Done when

- [ ] Every test above is written and passes, along with the old ones
- [ ] `npm run typecheck` passes
- [ ] `security-reviewer` has checked it
- [ ] The report says plainly that real Apple login wasn't tested. That happens in plan 5

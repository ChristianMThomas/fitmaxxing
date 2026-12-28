# Plan 5: test on a real iPhone

**Agent:** `tester` for part A. **Christian** does parts B to D.

## Why

Apple rejects apps that crash or have obvious bugs ([guideline 2.1](https://developer.apple.com/app-store/review/guidelines/#performance)). Fitmaxxing has never run on a real iPhone, and Apple login can't be tested anywhere else.

---

## Part A, `tester`: check it's ready to build

Runs in round 1 and again in round 3. Changes nothing.

- [ ] `npm test` and `npm run typecheck` pass
- [ ] The iPhone version builds: `npx expo export --platform ios --output-dir <a temporary folder outside the repo>`
- [ ] `app.json` has the bundle ID `com.christianmthomas.fitmaxxing` and `usesAppleSignIn: true`
- [ ] `eas.json` has the `preview` and `production` profiles
- [ ] Nothing secret is in the repo: no `.p8` file, no `.env`, no `sb_secret_` key
- [ ] In the browser at iPhone size: every tab, a full workout, the rest timer, a penalty and a rank up

Report what passed, what failed and what couldn't be tested.

---

## Part B, Christian: the Apple account

This can be done today, before any fixes. Don't paste passwords or sign-in codes into a chat or this repo.

1. [ ] Get the phone that receives the account's sign-in codes. Apple sends them to the trusted phone number, or to a device already signed in.
2. [ ] Sign in at [developer.apple.com/account](https://developer.apple.com/account). Check that the membership is active and accept any new agreement.
3. [ ] If the phone number is old, change it at [account.apple.com](https://account.apple.com) while you can still sign in.
4. [ ] Check whose name is on the membership. For an individual account, that person's legal name shows as the seller on the App Store.
5. [ ] Sign in at [appstoreconnect.apple.com](https://appstoreconnect.apple.com) with the same account and make sure it opens.

## Part C, Christian: first build on your iPhone

Also possible today. It works from Windows, because Expo builds in the cloud.

1. [ ] **Turn on Apple login in Supabase.** Authentication, Providers, Apple. Turn it on, and put `com.christianmthomas.fitmaxxing` under Client IDs. Leave the secret key empty.
2. [ ] **Check the build has the Supabase settings.** Without them, the login button is missing and nothing says why.

   ```
   npx eas-cli@latest env:list --environment preview
   npx eas-cli@latest env:list --environment production
   ```

   Both lists need `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. If one is missing, copy the value from Supabase's API settings and run this, once per name and environment:

   ```
   npx eas-cli@latest env:set --name NAME --value VALUE --environment preview --visibility plaintext
   ```

   Only use the publishable key. Never use the secret one.
3. [ ] **Register your iPhone.** Choose Website, open the link on the iPhone, and install the profile it gives you in Settings.

   ```
   npx eas-cli@latest device:create
   ```

4. [ ] **Build.** Sign in to Apple when asked, and let Expo make the certificates.

   ```
   npx eas-cli@latest build --platform ios --profile preview
   ```

5. [ ] **Install.** Scan the code with the iPhone camera. If the iPhone asks for Developer Mode, turn it on in Settings, Privacy & Security.

If the build says the iPhone isn't ready, wait. On a new or just renewed membership, Apple can take 24 to 72 hours to accept a new device.

**This first build doesn't have the five fixes.** Use it to test Apple login and look for crashes. Leave the "Delete account" checks for the second build.

## Part D, Christian: second build through TestFlight

After rounds 1 to 3 are done, and the website and account deletion are live.

```
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

This also creates the app in App Store Connect, so **it's the first time we learn whether Apple accepts the name Fitmaxxing.** Install Apple's TestFlight app, add yourself as an internal tester in App Store Connect, and install from there. Internal testing doesn't need Apple's review.

If Apple emails about missing "privacy manifest" reasons, give the email to Claude. It's a small change in `app.json`.

### Checklist

Write pass or fail beside each one, with a screenshot of anything wrong.

**The app**
- [ ] Opens without crashing, and the intro plays
- [ ] Name, stats and physique setup all work
- [ ] Every tab opens, and nothing is hidden behind the notch or the bottom bar
- [ ] A full workout: sets, rest timer, timed holds, clips
- [ ] Close the app in the middle of a workout and reopen it. Progress is still there
- [ ] The next day opens properly, and a missed mission opens the penalty
- [ ] Largest text size in Settings: everything can still be read and tapped

**Apple login**
- [ ] Log in, and progress is saved
- [ ] Close Apple's sheet halfway. Nothing breaks
- [ ] Log out, then log back in. Progress returns
- [ ] Turn on airplane mode, do a set, turn it off. The set is saved
- [ ] Log in with "Hide My Email", if you have a second Apple Account to try

**Apple Health, only if the steps feature is in this build**
- [ ] "Connect Apple Health" opens Apple's permission screen, which asks to read steps only
- [ ] The step count matches the Health app, and 10,000 steps ticks the mission
- [ ] Refuse access. The app still works, and steps can be ticked by hand
- [ ] The privacy policy and the App Store description both mention Apple Health

**The fixes**
- [ ] No "Video coming", "coming later" or "for now" anywhere
- [ ] Privacy policy and Help open from Profile
- [ ] Delete account works and says it's finished
- [ ] In iPhone Settings, Fitmaxxing is gone from the Sign in with Apple list
- [ ] Log in again with the same Apple Account. It starts as a new player

**iPad**
- [ ] If you can borrow one, open every screen. Apple may review it on an iPad, even though it's an iPhone app

## Done when

- [ ] Every check passes on the TestFlight build, or the problem is written down and assigned

# Keystone Collective app (React + Expo)

One codebase for the web app, iPhone and Android. It uses the same Supabase project as the current web app, so accounts and data carry over.

## Run it

```sh
cd app
npm install
npx expo start          # press w for web, or scan the QR code with Expo Go
npx expo export -p web  # static web build in dist/
```

## Where things are

- `src/app/` screens (Expo Router: every file is a route)
  - `(auth)/` sign in, create account, forgot password, check your email
  - `welcome.tsx` the three setup questions
  - `(app)/` signed-in screens inside the sidebar / bottom-tab frame
- `src/lib/` Supabase client (`supabase.ts` web, `supabase.native.ts` phones), account state, wording and options
- `src/components/` shared pieces: buttons, fields, cards, the app frame

## Status

Moved over: sign in, sign up (email and Google on web), password reset, setup questions, home with next step and progress, all four applications (drafts saved on the device), profile with live preview and review, member directory, projects, and the Hub workspace (overview, applications with scoring, member review, view as a member, teams, project bank, pricing, team access).

Everything the current web app does now works here too.

Before the phone apps ship, add `keystone://` to the Supabase redirect allow list and set the iOS bundle ID and Android package name in `app.json`.

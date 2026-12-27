# Intent: sign-in, search and a user menu

## Problem

Accountable runs on one computer for one person. A team can't share it, nobody signs in, and there's no quick way to find a record.

## Proposed outcome

A small team shares one Accountable on the web. Everyone signs in and works on the same organizations, contacts and deals, and each record shows who added it. A search box in the top bar finds any organization, contact or deal. A menu under your initials holds the theme, light, dark or system, changing your name, and signing out.

## Constraints

- The deployed app's data lives in Postgres on Supabase, still through Prisma with no raw SQL. Development uses a local SQLite database, and connects to Supabase only when someone asks for it with a separate command. The tests keep their own SQLite databases. A Prisma schema targets one database type, so there are two schemas with their own migrations, and a check fails if their models differ.
- Sign-in uses Supabase Auth with an email and password. The browser holds only the publishable key. The backend checks the token on every request and takes the user from it, never from the request.
- There's no sign-up page. People are added in Supabase's dashboard, with only an email and password.
- The first time someone signs in, Accountable asks for their name and saves it. That name is what everyone sees on the records they add, and it gives the initials on their menu. They can change it later from the menu.
- The settings for Supabase live in .env as DATABASE_URL, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.
- Each organization, contact, deal and activity records who added it and who last changed it.
- The end-to-end tests and ui-check sign in without anyone's real password and never touch Supabase. CI needs no secrets.
- Search ignores case and works the same on SQLite and Postgres.
- The theme moves from the dark mode button into the menu. System follows the device's setting.
- The deployed app needs an internet connection, for Supabase. Development and the tests still run without one.
- The app deploys to a DigitalOcean basic droplet as one web service, at https://accountable.olhosdeaguia.net: NestJS serves the built frontend and the API, and migrations run when it starts. Another app already runs on olhosdeaguia.net and must not be disturbed. A droplet is a bare server, so the plan covers the subdomain, HTTPS, restarting the app after a crash or reboot, and how a new version gets there.
- Every unit test, old and new, runs in under a second on this computer, because CI runs on a much slower machine.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Roles and permissions: everyone can do everything.
- Moving the data in the local SQLite file to Supabase. Supabase starts with the sample data.
- Signing in with Google, magic links or a password reset.

## Success criteria

1. npm run check passes and never touches Supabase, with or without the settings in .env.
2. Signed out, every page shows the sign-in screen and every API route refuses. Signed in, everything works as before.
3. Every record and activity shows who added it.
4. Search finds an organization, a contact and a deal by part of a name, in any case.
5. The menu's theme choice is remembered, and System follows the device's setting.
6. The built app runs on this computer the way the droplet runs it, signed in against Supabase.
7. Someone signing in for the first time is asked for their name once, and their initials and the records they add then show it. They can change it later from the menu, and every record they added shows the new name.

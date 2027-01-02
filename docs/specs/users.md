# Users, sign-in and the user menu

Everyone who signs in shares the same organizations, contacts, deals and company settings, and can do everything. There are no roles.

## Signing in

- **U1** Signed out, every address shows the sign-in screen, and every route under `/api` refuses with 401 and returns no data. After signing in, the person lands on the page they asked for.
- **U2** People sign in with an email and password, through Supabase Auth. There is no sign-up page: people are added in Supabase's dashboard, with their email confirmed there, and new sign-ups are turned off in the Supabase project, because the browser's key would otherwise let anyone create an account.
- **U3** A wrong email or password says "That email and password don't match." without saying which is wrong. If Supabase can't be reached, the screen says "Can't reach the sign-in service. Check your internet connection." After too many tries it says "Too many attempts. Wait a few minutes, then try again." The email stays filled in each time.
- **U4** The session is remembered per browser, survives a refresh and a browser restart, and is renewed by itself while the app is open. If it can't be renewed, or the backend refuses it, the sign-in screen appears, and anything typed in an open form is lost.
- **U5** The backend checks the token on every request and takes the person from it. Anything in a request that says who is making it is ignored. Someone removed in Supabase's dashboard can't renew their session, so they lose access within an hour, when their current token runs out.

## Names

- **U6** The first time someone signs in, Accountable asks "What's your name?" before showing anything else. The name is required, up to 80 characters, with spaces at either end removed. Until it is saved, every other API route refuses with 403. After that it isn't asked for again, and the person can change it with "Change name" in the user menu, under the same rules. Nobody can change someone else's.
- **U7** The initials are the first letters of the first and last words of the name, in capitals: "Dana Reyes" gives DR, and "Dana" gives D.

## Who added what

- **U8** Every organization, contact, deal and activity records who added it and who last changed it. Adding sets both. The backend sets them from the token. Editing, moving a card to another stage or place, marking a follow-up done, and unlinking a record because another was deleted all count as changes. Cards that only shift to make room don't.
- **U9** Organization, contact and deal pages show "Added by Dana Reyes". So does every timeline entry, and every entry in the dashboard's recent activity shows the name. A stage-change entry shows who moved the deal. Who last changed a record is stored and returned by the API, but no screen shows it. The company settings are the other way round: their page shows who last changed them (K5), and nobody is recorded as adding them.
- **U10** A changed name shows on everything the person has added, old records included, and changes their initials. Sample records show "Added by Sample data". The name stays on a person's records after they are removed in Supabase.

## The user menu

- **U11** A round button with the person's initials, at the right of the top bar, opens a menu with their name and email, the theme choice, "Settings", "Change name" and "Sign out". "Settings" opens the company settings (see [Company settings](settings.md)).
- **U12** The theme is Light, Dark or System, with the current one marked. Choosing one applies it at once and is remembered per browser (see G11). The menu stays open, so the person can see the change and try another.
- **U13** "Sign out" ends the session in this browser only, clears the loaded data from memory and shows the sign-in screen. The theme choice is kept.

## Screen

**Sign-in.** A surface panel, 400px wide with a 24px radius and a 1px Border outline, centered on the canvas, with no sidebar or top bar. From the top: the logo (ring and wordmark), "Sign in" in heading size, the Email and Password fields with their labels above, and a full-width primary "Sign in" button. An error shows above the button in Alert. While it signs in, the button is disabled and says "Signing in…". The screen follows the saved theme.

**Your name.** The same panel, with "What's your name?" in heading size, the line "Your team sees it on the records you add." in muted text, a Name field, a primary "Continue" button, and "Sign out" as a Violet text link below.

**User menu.** The button is a 32px avatar: Violet text initials on Periwinkle Wash. The menu sits on the raised surface with a 12px radius and `--shadow-overlay`, aligned to the button's right edge. It shows the name in label weight with the email below in muted text; then "Theme" as a small muted label above three rows, Light (sun icon), Dark (moon) and System (monitor), with a Violet text check on the current one; then "Settings" (gear icon), "Change name" (pencil) and "Sign out". Divider lines separate the three groups. "Change name" opens a dialog with the Name field filled in, Cancel and "Save", and saving says "Name saved".

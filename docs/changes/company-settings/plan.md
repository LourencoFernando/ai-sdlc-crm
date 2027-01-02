# Plan: company settings

This plan turns `intent.md` into work. Requirement IDs (K1, U11, G4…) refer to the area files in `docs/specs/`, which already describe the product with this change; most of it is in `docs/specs/settings.md`. No new packages are needed. The plan ends with the build: ui-check, the review and `docs/IMPROVE.md` come later.

## Files that change

New files are marked (new).

### Database and sample data

| File | Change |
|------|--------|
| `backend/prisma/sqlite/schema.prisma`, `backend/prisma/postgres/schema.prisma` | The same new model in both: `CompanySettings`, table `company_settings`, with `id` always 1 and `updatedBy` pointing to `User`. The tax rate is a whole number, `taxRateThousandths`, in the column `tax_rate` |
| `backend/prisma/sqlite/migrations/<time>_company_settings/`, `backend/prisma/postgres/migrations/<time>_company_settings/` (new) | Create the empty table. The Postgres one also turns on row level security, with no policies |
| `backend/src/seed/sample-settings.ts` (new) | Larkfield Systems' settings (S6) |
| `backend/src/seed/seed-database.ts` | Adds them with the sample data, credited to "Sample data". `seedIfNew` still decides by people and records alone: settings can't exist without a person |
| `backend/src/seed/clear.ts` | Deletes the settings too, so `npm run seed` replaces them and the test reset can delete the people they point to |

### API

| File | Change |
|------|--------|
| `backend/src/company-settings/company-settings.module.ts`, `.controller.ts`, `.service.ts`, `company-settings.dto.ts` (new) | `GET` and `PATCH /api/settings`, and the checks and messages in K2. The area imports only from `common/`, `auth/` and `prisma/` |
| `backend/src/company-settings/tax-rate.ts`, `tax-rate.spec.ts` (new) | Checks a percentage and converts it to and from thousandths |
| `backend/src/app.module.ts` | Loads the module |
| `backend/test/company-settings.e2e-spec.ts` (new) | The API tests under Proof |
| `backend/test/database.e2e-spec.ts`, `migrations.e2e-spec.ts`, `test-support.e2e-spec.ts` | The sample settings, upgrading, row level security, and the reset |

### Page

| File | Change |
|------|--------|
| `frontend/src/api/company-settings.ts` (new) | The types, `GET` and `PATCH`, and the query key |
| `frontend/src/features/company-settings/CompanySettingsPage.tsx`, `company-settings.css` (new) | The header with its "Last changed" line and Save, the three panels, and the loading placeholders |
| `frontend/src/features/company-settings/settings-form.ts` (new) | The form's checks, the settings as form text, and the changed fields as a request |
| `frontend/src/components/DiscardChanges.tsx` (new), `frontend/src/components/Dialog.tsx` | The "Discard your changes?" question and the browser's leave warning move out of `Dialog`, so the page uses the same ones. Dialogs behave as before |
| `frontend/src/lib/format.ts` | `Jan 2, 2027 at 3:45 PM`, in the browser's time zone |
| `frontend/src/app/router.tsx` | `/settings` |
| `frontend/src/features/users/UserMenu.tsx` | "Settings", with a gear icon, above "Change name" |
| `settings-form.test.ts`, `CompanySettingsPage.test.tsx` (new, beside their code), `UserMenu.test.tsx`, `components.test.tsx`, `format.test.ts` | The tests under Proof. The menu now holds a link, so its test needs a router |

### End-to-end tests and docs

| File | Change |
|------|--------|
| `e2e/company-settings.spec.ts` (new), `e2e/layout.spec.ts`, `e2e/dark-mode.spec.ts` | The end-to-end tests under Proof |
| `.claude/agents/ui-check.md` | `/settings` in its list of pages |
| `docs/STATUS.md`, and `docs/specs/` if something turns out differently | Progress after each phase |

## Order of work

Each phase ends with `npm run check:quick` passing, the times of the slowest tests looked at, a line in `docs/STATUS.md` and a commit. Within a phase, each test is written with the code it covers.

### Phase 1: Database and API

1. Add the model to both schemas and write both migrations. The Postgres SQL comes from comparing the old and new schema files with `prisma migrate diff`, which needs no database. Nothing connects to Supabase.
2. Add the settings to `clear.ts` first, then to the sample data. Until they are cleared, every end-to-end reset would fail on the people they point to.
3. Write `tax-rate.ts` and its tests.
4. Build `GET /api/settings`. Before the first save, every value is null.
5. Build `PATCH /api/settings`:
   - Check every field sent, and refuse the whole request if one is wrong (K4).
   - With no settings in the request, change nothing and return the current ones.
   - With a company name, create or update the row in one upsert. Without one, update the row, and if there is none, refuse with "Enter the company name".
   - Write only the fields sent, in one statement, without reading the row first, so two people's changes are both kept (K7).

### Phase 2: The page

1. Move the discard question and the leave warning out of `Dialog`. Its existing tests must pass unchanged.
2. Add the client functions, the date and time format, and `settings-form.ts`.
3. Build the page:
   - Load the settings into the form. When newer ones arrive, replace only the fields the person hasn't changed.
   - Send only the changed fields. The fields are read-only while saving, so nothing typed during a save is lost.
   - After a save, show the returned settings, update the "Last changed" line and say "Settings saved".
   - After a refused save, put the focus on the first wrong field in the page's order, whether the page or the backend refused it.
   - Ask before going to another path with unsaved changes (K8).
4. Add the route and the menu item.

### Phase 3: End-to-end tests and the full check

1. Write the end-to-end tests.
2. Add `/settings` to the ui-check agent.
3. Compare the app with every requirement in `docs/specs/settings.md` and every line of the intent, and fix what's missing.
4. Run the full `npm run check`.

## Risks

| Risk | What we do |
|------|------------|
| **The live database.** Merging to `main` deploys, and the deployment runs the migration on Supabase | The migration only adds a table, so the release before still works if the deployment goes back. The build never connects to Supabase |
| **Running against Supabase before the merge,** which `docs/specs/testing.md` asks for, also adds the table to the live database. Until the merge, `npm run dev:supabase` from `main` would then refuse to start | It comes after this plan, and only when the owner says so |
| **Row level security forgotten** on the new table, which would open it to anyone with the browser's key | It's in the same migration, and the migrations test checks every table |
| **Blank read as zero.** In JavaScript, an empty text converts to 0, which would save "not set" as 0% or due on receipt | Check for blank before converting. Both directions have tests, on the page and in the API |
| **A mistyped number read as blank.** A browser's number field gives an empty value for text it can't read, so a typo would clear the tax rate without a word | Text fields with a numeric keypad hint, checked by our own rules |
| **Decimals that don't come out exactly,** such as 1.005 × 1000 | Round to thousandths, and accept a rate only if converting it back gives the same number. Tested with awkward values |
| **Two first saves at once** could both try to create the row | The fixed id and a single upsert. Tested with both requests sent together |
| **Newer settings replacing what someone is typing.** Saving a deal from the sidebar's "New deal" reloads everything, this page included | Only unchanged fields take new values. Tested |
| **The discard question** in the wrong place, such as after a save or on choosing "Settings" while already there | Ask only when the path changes and the form has unsaved changes. Each case is tested |
| **Changing `Dialog`,** which every form uses | Its tests stay as they are and must pass, and it's the first step of its phase |
| **Times that depend on the computer,** in the "Last changed" line | Tests build their times in the local time zone. Browsers may put a special narrow space before "PM", so the format uses a plain one |
| **Slow tests.** On 2027-01-02, all 236 backend and 317 frontend tests passed in under a second on this computer while it was busy. The slowest took 0.70 and 0.75 seconds, which leaves little room | The rules are mostly tested as plain functions. The API tests share one app where they can, and page tests fill in only the fields they need. Any test over 0.5 seconds is looked at before the phase ends |

## Proof

### Unit and API tests, backend (Jest)

- **Tax rate** (`tax-rate`): 0, 8.875, 1.005 and 100 convert exactly both ways. 100.001, 8.8755, −1 and text are refused.
- **Before the first save** (`company-settings`): every value is null, `updatedBy` and `updatedAt` included. A first save without a company name is refused, and so is a blank name.
- **Limits:** each field at its limit is saved, and just past it is refused with the message in K2. That covers tax rates of 150 and −1, payment terms of 400, −1 and 1.5, a prefix of 11 characters and one with a space or a symbol, and numbers sent as text.
- **All or nothing:** a request with one wrong field and one right one saves neither, and names the wrong one.
- **Blank and zero:** 0 comes back as 0 and null as null, for the tax rate and the payment terms. Blank text is saved as null.
- **Two people:** changes to different fields are both kept, the last change to the same field wins, and two first saves at once both succeed.
- **Who and when:** set from the token and the backend's clock, and ignored in the request. A request with no settings in it leaves them alone. A changed name shows.
- **Sign-in** (`auth`, existing): it already goes through every registered route, so both new ones must give 401 without a token and 403 before a name.
- **Sample data** (`database`): a new database gets Larkfield Systems. One with records or people doesn't. `npm run seed`'s function replaces changed settings.
- **Migrations** (`migrations`): an older SQLite database keeps its records and has no settings, and `company_settings` has row level security in Postgres.
- **Reset** (`test-support`): works when someone has saved the settings.

### Unit tests, frontend (Vitest)

- **The form** (`settings-form`): each rule and message, blank against zero, text that isn't a number, and only the changed fields in the request.
- **The page** (`CompanySettingsPage`):
  - the settings, the "Last changed" line, and "Nobody has saved the settings yet."
  - Save disabled until something changes
  - a save sends only the changed field and says "Settings saved"
  - a field the backend refuses shows its message and takes the focus
  - a save that can't reach the backend keeps what was typed
  - newer settings don't replace what was typed
  - leaving asks, "Keep editing" stays, "Discard" goes, and nothing is asked without changes or after a save
- **The menu** (`UserMenu`): "Settings" is there and opens `/settings`.
- **Dates** (`format`): morning, afternoon, midnight and noon.
- **Dialogs** (`components`): the existing discard and leave-warning tests, unchanged.

### End-to-end tests (Playwright)

- **`company-settings.spec.ts`:**
  - open Settings from the menu, change several fields, save, and find them after a refresh
  - a second person signs in, sees the same settings and who changed them, and changes one
  - a tax rate of 150% and payment terms of 400 days are refused with their messages, on the page and straight through the API, and nothing is saved
  - a cleared tax rate stays blank after a refresh, and 0 stays 0
  - with unsaved changes, a sidebar link and the Back button both ask, and "Keep editing" keeps what was typed
- **`layout.spec.ts`:** at 1024, 1280 and 1440px, the settings keep two columns and nothing is cut off.
- **`dark-mode.spec.ts`:** the settings page in dark mode.
- **All the existing specs,** unchanged. Each fails on any error in the browser's console (G8).

### Success criteria

| Criterion | Proved by |
|-----------|-----------|
| 1. `npm run check` passes | Phase 3 |
| 2. Settings are saved, and everyone sees the same ones | `company-settings` and `company-settings.spec.ts`, with two people |
| 3. Values out of range are refused, on the page and through the API | `tax-rate`, `company-settings`, `settings-form` and `company-settings.spec.ts` |
| 4. Who last changed them and when, or that nobody has | `company-settings`, `CompanySettingsPage` and `company-settings.spec.ts` |
| Every unit test under a second | The times Jest and Vitest report, looked at after each phase |

# Plan: products

This plan turns `docs/changes/products/intent.md` into work. Requirement IDs (R1, F1, G4…) refer to the area files in `docs/specs/`, which already describe the product with this change. So does the brand reference, so the build only corrects them if something turns out differently.

It needs no new dependency. It ends with the build: ui-check, the review, the run against Supabase and `docs/IMPROVE.md` come later.

## Files that change

New files are marked (new).

### Database and sample data

| File | Change |
|------|--------|
| `backend/prisma/sqlite/schema.prisma`, `backend/prisma/postgres/schema.prisma` | The same `Product` model in both: `name`, `nameKey` (unique), `description`, `unitPriceCents`, `unit`, `archived` (false by default), and who added and last changed it, with indexes on those two. `User` gains the two matching relations |
| `backend/prisma/sqlite/migrations/<date>_products/`, `backend/prisma/postgres/migrations/<date>_products/` (new) | Create the `products` table and change nothing else. The Postgres one also turns on row level security for it |
| `backend/src/seed/sample-products.ts` (new) | The 13 products: name, description, price in cents, unit and whether it's archived (S6). Not in `sample-data.ts`, which is long already and builds dated records |
| `backend/src/seed/seed-database.ts` | Adds the products with the rest of the sample data. A new `addProductsIfNone` fills a database that has none, and adds the "Sample data" person if it's missing |
| `backend/src/seed/seed-on-start.ts` | Calls `addProductsIfNone` after `seedIfNew`, and says so when it adds any |
| `backend/src/seed/clear.ts`, `seed.ts` | Clear products too, and count them in what `npm run seed` prints |

### Backend

| File | Change |
|------|--------|
| `backend/src/common/names.ts` | `nameKey`: trimmed, lower case, accents stored one way. It is the `normalize` now private to `domain/search.ts`, moved so that `products/` needn't import from the CRM |
| `backend/src/domain/search.ts` | Uses it. Search behaves as before |
| `backend/src/products/` (new): `product.dto.ts`, `products.controller.ts`, `products.service.ts`, `products.module.ts`, `units.ts` | `GET` and `POST /api/products`, `GET` and `PATCH /api/products/{id}`, and no `DELETE`. Checks the fields, sets `nameKey`, and leaves it out of every response |
| `backend/src/search/search.service.ts` | Active products, with price and unit |
| `backend/src/app.module.ts` | Loads the products module |

### Frontend

| File | Change |
|------|--------|
| `frontend/src/api/products.ts` (new) | The product type, units, client functions and query keys, apart from the CRM's `types.ts` and `endpoints.ts` |
| `frontend/src/api/search.ts` | Products in the results |
| `frontend/src/lib/prices.ts` (new) | `USD 49.50` from cents, and cents from typed text, worked out from the digits rather than by multiplying decimals |
| `frontend/src/features/products/` (new): `ProductsPage.tsx`, `ProductPage.tsx`, `ProductForm.tsx`, `ArchivedPill.tsx`, `use-archive.ts`, `units.ts`, `products.css` | The table with "Show archived", the record page, the form, the pill, archiving and restoring with their messages, and the units' wording in the table and after a price |
| `frontend/src/components/RowActions.tsx`, `RecordPage.tsx` | Take Archive or Restore in place of Delete. The CRM's pages don't change |
| `frontend/src/app/router.tsx`, `Sidebar.tsx`, `forms.tsx` | The two routes, the Products link with its box icon, and `openProduct` |
| `frontend/src/features/search/GlobalSearch.tsx` | The Products group, and "Search by name" as the placeholder and accessible name |
| `frontend/src/test/fixtures.ts` | Sample products for the component tests |

### Tests and docs

| File | Change |
|------|--------|
| The test files named under [Proof](#proof) | New tests, and existing ones that list the sections, the search groups or the search box's old name |
| `e2e/api.ts` | Reads products from the test backend |
| `.claude/agents/ui-check.md` | Adds `/products`, a product's page and the "Show archived" toggle to what it checks |
| `docs/STATUS.md` | An entry in each phase's commit |
| `docs/spec.md`, `docs/specs/` | Only if something turns out differently |

## Order of work

Each phase ends with `npm run check:quick` passing, the unit test times listed, a line in `docs/STATUS.md` and a commit. The tests are written with the code they cover.

The intent, the spec and the brand reference are committed. Commit this plan before any code.

### Phase 1: The table and the sample products

1. Add `nameKey` to `common/names.ts` and switch search to it. The existing search tests must pass unchanged.
2. Add the model to both schemas and write the migrations without connecting to Supabase. The Postgres one comes from `prisma migrate diff`, comparing the old schema with the new.
3. Write the 13 products, then seeding, clearing and `addProductsIfNone`.
4. Start the app with `npm run dev` on a copy of a local database from before this change, named with `ACCOUNTABLE_DB`. The products appear once, and everything else is as it was.

### Phase 2: The API

1. Write the checks, service and routes. Look for the name first, to say whether an active or an archived product has it. If two people save at once and the unique index refuses the second, give the same 409 under the name.
2. Add products to `GET /api/search`, and to the frontend's type for it, so both sides still agree.

### Phase 3: The screens

Use the brand skill.

1. Write `lib/prices.ts` and the API client.
2. Let the two shared components take Archive or Restore.
3. Build the form, the table and the product page, then the route and the sidebar link.
4. Add the Products group to the top bar's search, and change its text. The end-to-end tests that find the box by its old name change in the same commit.

### Phase 4: End to end

1. Write `e2e/products.spec.ts` and extend the existing specs.
2. Use the section in the browser with `npm run dev`, in both modes, at 1280px and 1024px: add, edit, find, archive and restore a product, with no errors in the console.
3. Run the full `npm run check`, and check the unit test times with nothing else running. The build is done when both pass.

## Risks

| Risk | What we do about it |
|------|---------------------|
| **Filling the live database goes wrong,** or touches the team's records. It happens by itself on the first start after the merge. | `addProductsIfNone` only inserts, in one transaction, and only when there are no products. Tests run it on a database with records, twice, and with every product archived. |
| **The live database is filled before the merge.** The check by hand against Supabase uses `npm start`, which applies the migration and adds the products to the team's real database. | Left out of the build. It needs the owner's OK when its turn comes. |
| **A release that fails goes back, but its migration stays.** | The migration only adds a table, which the release before it ignores. |
| **Two products end up with the same name,** when two people save at once or because the two databases compare letters differently. | The backend works out `nameKey`, and a unique index on it has the last word in both. |
| **A price is off by a cent.** In decimals, 1.15 × 100 is 114.99999999999999. | Cents come from the typed digits, and the API takes only whole numbers. Tests cover prices like this one. |
| **A typed comma changes the price a hundredfold,** such as 49,50 read as 4950. | Commas count only as thousands separators, as in 1,200.00. Anything else is refused with a message. |
| **Saving an edit restores a product that someone else has just archived.** | The form never sends `archived`, and a `PATCH` without it leaves it alone. |
| **The API's price error doesn't show in the form,** because the API calls the field `unitPriceCents`. | The form's field has the same name. A test has the API refuse a price. |
| **The table says "No products yet"** when every product is archived and hidden. | The page says that there are no active products, and "Show archived" stays in reach. |
| **Changing the shared components breaks Delete** on the CRM's pages. | Their existing tests stay as they are and must pass. |
| **No automated test runs on Postgres.** | The schema check, no raw SQL outside the migrations, names compared in code, and the later check by hand. |
| **A unit test goes over a second.** The slowest of today's 553 takes 744 ms: a tooltip test, which waits for the app's own delay. In the backend it's 496 ms, and that test loads the sample data, which now grows a little. | List the times after each phase and split any new test over 700 ms. Check tooltips only in the tests that already do. |
| **`company-settings` changes the same files:** both schemas, the seed, `app.module.ts`, `router.tsx`, `architecture.md` and others. | Keep edits to shared files small, and put new code in files of its own. Whichever branch merges second brings in `main`, gives its migration the later date, and runs the full check again. |

## Proof

### Unit and API tests, backend (Jest)

- **`src/common/names.spec.ts`** (new): `nameKey` with capitals, accented capitals, an accent stored as one character or two, and spaces at either end.
- **`src/seed/sample-products.spec.ts`** (new): 13 products, 2 archived, no name used twice, every one with a description, a unit from the list and a price in whole cents within range, some of them not whole dollars (S6).
- **`test/products.e2e-spec.ts`** (new):
  - Adding, reading, listing and editing. The list includes archived products, and `nameKey` is never returned.
  - Names: required, trimmed, up to 200 characters. A name already in use is refused with 409 when adding and when editing, in other capitals and accents, with the message for an active or an archived product. A product can keep its own name or change only its capitals.
  - Two identical names sent at the same moment: one is saved and the other gets 409.
  - Prices: 0 and the highest are accepted. A negative, a fraction of a cent, text, nothing and one cent too many get 422.
  - Units: each of the seven is accepted, and any other gets 422.
  - Archiving and restoring change nothing else, and an edit leaves an archived product archived.
  - `DELETE` gives 404 and the product stays.
- **`test/added-by.e2e-spec.ts`**: adding, editing, archiving and restoring a product. People sent in the request are ignored.
- **`test/search.e2e-spec.ts`**: finds an active product with its price and unit, and not an archived one or a match in a description.
- **`test/database.e2e-spec.ts`**: a new database gets the products. One with records and no products gets only the products, credited to "Sample data", once, and with every product archived it gets none. Seeding replaces them.
- **`test/migrations.e2e-spec.ts`**: a database with records keeps them through the new migration, and `products` has row level security in Postgres.
- **`test/auth.e2e-spec.ts`**: no change. It lists every route by itself, so it covers the new ones.

### Unit tests, frontend (Vitest)

- **`lib/prices.test.ts`** (new): `USD 0.00`, `USD 49.50` and `USD 1,200.00` from cents. Cents from 49.5, 49.50, 1,200.00, 1.15 and 0. Refuses 49,50, 1.005, -1, text, nothing and a price over the limit.
- **`features/products/products.test.tsx`** (new):
  - Table: order, search by name and description, "Show archived" with its count, the pill, the wording when there are none or all are archived, and the archive and restore buttons with their messages, a failed one included.
  - Form: required fields, a price with three decimals, cents and unit sent, `archived` not sent, and the API's name and price errors under their fields.
  - Page: the price with its unit, the whole description, who added it, Restore on an archived product, and one that doesn't exist.
- **`components/components.test.tsx`**: a row with Archive, and with Restore, by accessible name.
- **`features/search/GlobalSearch.test.tsx`**: the Products group, opening a product, and the new name.
- **`app/Sidebar.test.tsx`**, **`features/forms.test.tsx`**: the Products link, and opening the product form.

### End-to-end tests (Playwright)

- **`products.spec.ts`** (new):
  - Add a product, find it in the table and change its price. Archive it, and it leaves the table and the top bar's search. Turn on "Show archived", restore it, and find it in the top bar again. Its changes last through a refresh.
  - A name already in use, in other capitals, shows the message under the name and keeps what was typed.
- **`search.spec.ts`**: a product found from another page and opened.
- **`added-by.spec.ts`**: a new product shows who added it.
- **`start.spec.ts`**, **`dark-mode.spec.ts`**: Products among the sections, 11 shown, in light and dark mode.
- **`layout.spec.ts`**: at each width it already tests, the row actions stay in their column and a long description is cut short without widening the table. The price and unit fields line up in the form.
- **`sign-in.spec.ts`**: `/products` shows only the sign-in screen when signed out.

### Success criteria

| Criterion | Proved by |
|-----------|-----------|
| 1. `npm run check` passes | The full run at the end of Phase 4 |
| 2. Added, edited, found, archived and restored | `products.spec.ts` |
| 3. Dollars and cents, with the unit, everywhere | `prices.test.ts`, `products.test.tsx` and `GlobalSearch.test.tsx` |
| 4. No two products share a name | `products.e2e-spec.ts`, and `products.spec.ts` through the page |
| 5. Sample products, and a database in use filled once | `sample-products.spec.ts` and `database.e2e-spec.ts` |
| Every unit test under a second | The times Jest and Vitest report, listed after each phase |

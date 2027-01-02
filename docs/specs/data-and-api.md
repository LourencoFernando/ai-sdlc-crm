# Data model and API

## Data model

| Table | Columns |
|-------|---------|
| `users` | `id` (the person's id in Supabase Auth), `name`, `created_at`, `updated_at` |
| `organizations` | `id`, `name`, `website`, `industry`, `notes`, `added_by_id` (FK, required), `updated_by_id` (FK, required), `created_at`, `updated_at` |
| `contacts` | `id`, `first_name`, `last_name`, `email` (unique when not null), `phone`, `job_title`, `organization_id` (nullable FK), `status` (`lead`, `qualified`, `customer`), `added_by_id` (FK, required), `updated_by_id` (FK, required), `created_at`, `updated_at` |
| `deals` | `id`, `name`, `organization_id` (FK, required), `contact_id` (nullable FK), `stage` (`new`, `qualified`, `proposal`, `negotiation`, `won`, `lost`), `value` (integer dollars), `probability` (integer 0–100), `close_date` (date), `position` (integer, order within its stage), `added_by_id` (FK, required), `updated_by_id` (FK, required), `created_at`, `updated_at` |
| `activities` | `id`, `kind` (`note`, `call`, `email`, `stage_change`), `contact_id` (nullable FK), `deal_id` (nullable FK), `description`, `occurred_on` (date), `follow_up_on` (nullable date), `done` (bool), `from_stage`, `to_stage` (stage changes only), `added_by_id` (FK, required), `updated_by_id` (FK, required), `created_at`, `updated_at` |
| `products` | `id`, `name`, `name_key` (unique), `description`, `unit_price_cents` (integer cents), `unit` (`each`, `hour`, `day`, `month`, `year`, `user_month`, `user_year`), `archived` (bool), `added_by_id` (FK, required), `updated_by_id` (FK, required), `created_at`, `updated_at` |

- A row in `users` is added when someone gives their name (U6). `added_by_id` and `updated_by_id` point to it, and rows in `users` are never deleted. Emails and passwords stay in Supabase Auth. The "Sample data" person has a fixed id that Supabase never gives out, and the sample data loads by itself only while `users` and the records are all empty, except the sample products, which load whenever `products` is empty at start (G4). The SQLite migration credits any records already in a local database to "Sample data", because nobody was signed in when they were added.
- An activity must have a contact, a deal or both. `stage_change` activities have a deal, no contact and no follow-up.
- The stage probabilities live in one shared constant in the backend, which the API also exposes so the frontend never has its own copy.
- `name_key` is the product's name as the backend compares it (R2): in lower case, with accents stored one way. The backend sets it on every save and never returns it. Its unique index refuses a second product with the same name even when two people save at once, the same way on SQLite and Postgres.
- Indexes on every foreign key, on `deals (stage, position)` and on `activities (follow_up_on, done)`.

## API

Everything is under `/api` and uses JSON. Every route needs a signed-in person's token in the `Authorization: Bearer` header: 401 without a valid one, unknown routes included, and 403 until the person has given their name, except on `/api/me`. Organizations, contacts, deals, activities and products come with `addedBy` and `updatedBy`, each `{id, name}`, and any sent in a request are ignored. Field names in requests and responses are camelCase (`organizationId`, `closeDate`, `followUpOn`), and Prisma maps them to the snake_case columns in the Data model with `@map`. Errors return `{"detail": ..., "fields": {"email": "Already used by Dana Reyes"}}` with status 409 for a conflict and 422 for an invalid field. A global exception filter produces this shape, and the validation pipe uses 422 rather than Nest's default 400.

| Method and path | Purpose |
|-----------------|---------|
| `GET /api/me` | The signed-in person's name and email; the name is null until they give it |
| `PUT /api/me` | `{name}`: saves the signed-in person's own name, the first time and when they change it |
| `GET /api/search?q=` | Up to 5 organizations, contacts, deals and active products each, with the total matches of each (F1–F4) |
| `GET /api/meta` | Stages, their probabilities and the industry list |
| `GET/POST /api/organizations`, `GET/PATCH/DELETE /api/organizations/{id}` | Organizations, with counts and open pipeline in the list |
| `GET /api/organizations/{id}/delete-preview` | What deleting would do: the blocking deals, or the contacts to be unlinked |
| `GET/POST /api/contacts`, `GET/PATCH/DELETE /api/contacts/{id}` | Contacts; `?status=` filters |
| `GET /api/contacts/{id}/delete-preview` | The counts of activities to delete and deals to unlink |
| `GET /api/contacts/{id}/organization-change-preview?organizationId=` | The deals that would lose this contact as their main contact if it moved to that organization (or to none) |
| `GET/POST /api/deals`, `GET/PATCH/DELETE /api/deals/{id}` | Deals; POST and PATCH carry `today`, and a PATCH that changes the stage applies D2, D3 and D7 |
| `GET /api/deals/{id}/delete-preview` | The count of activities to delete |
| `POST /api/deals/{id}/move` | `{stage, index, today}`: moves the deal to a position in a column (an index past the end means the end), renumbers that column and the one it left in one transaction, applies the stage rules only when the stage changed, and returns the ordered deal ids of both columns |
| `GET /api/contacts/{id}/timeline`, `GET /api/deals/{id}/timeline` | Activities, newest first |
| `POST /api/activities`, `PATCH/DELETE /api/activities/{id}` | Activities; PATCH `{done}` marks a follow-up |
| `GET/POST /api/products`, `GET/PATCH /api/products/{id}` | Products, with `unitPriceCents`, `unit` and `archived`; the list includes archived ones. PATCH `{archived}` archives or restores, and a PATCH without it leaves that as it was. A name already in use gives 409, and a price that isn't a whole number of cents in range, or a unit that isn't on the list, gives 422. There is no DELETE (R4) |
| `GET /api/dashboard?today=YYYY-MM-DD` | All dashboard figures (B1–B7) in one response |

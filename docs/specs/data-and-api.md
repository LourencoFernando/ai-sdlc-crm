# Data model and API

## Data model

| Table | Columns |
|-------|---------|
| `organizations` | `id`, `name`, `website`, `industry`, `notes`, `created_at`, `updated_at` |
| `contacts` | `id`, `first_name`, `last_name`, `email` (unique when not null), `phone`, `job_title`, `organization_id` (nullable FK), `status` (`lead`, `qualified`, `customer`), `created_at`, `updated_at` |
| `deals` | `id`, `name`, `organization_id` (FK, required), `contact_id` (nullable FK), `stage` (`new`, `qualified`, `proposal`, `negotiation`, `won`, `lost`), `value` (integer dollars), `probability` (integer 0–100), `close_date` (date), `position` (integer, order within its stage), `created_at`, `updated_at` |
| `activities` | `id`, `kind` (`note`, `call`, `email`, `stage_change`), `contact_id` (nullable FK), `deal_id` (nullable FK), `description`, `occurred_on` (date), `follow_up_on` (nullable date), `done` (bool), `from_stage`, `to_stage` (stage changes only), `created_at`, `updated_at` |

- An activity must have a contact, a deal or both. `stage_change` activities have a deal, no contact and no follow-up.
- The stage probabilities live in one shared constant in the backend, which the API also exposes so the frontend never has its own copy.
- Indexes on every foreign key, on `deals (stage, position)` and on `activities (follow_up_on, done)`.

## API

Everything is under `/api` and uses JSON. Field names in requests and responses are camelCase (`organizationId`, `closeDate`, `followUpOn`), and Prisma maps them to the snake_case columns in the Data model with `@map`. Errors return `{"detail": ..., "fields": {"email": "Already used by Dana Reyes"}}` with status 409 for a conflict and 422 for an invalid field. A global exception filter produces this shape, and the validation pipe uses 422 rather than Nest's default 400.

| Method and path | Purpose |
|-----------------|---------|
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
| `GET /api/dashboard?today=YYYY-MM-DD` | All dashboard figures (B1–B7) in one response |

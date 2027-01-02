# Spec: Accountable

This spec describes Accountable as it stands today: what it does, the rules it follows and how it's built. This file is the summary and the index; the detail is in one file per area in `docs/specs/`, and together they are the spec. It is the authority on how the product behaves. The stack is in `docs/TECH_STACK.md`, and the look follows the brand skill (`.claude/skills/brand/`).

Each change to the product has its own folder, `docs/changes/<branch name>/`, with an `intent.md` (why and what) and a `plan.md` (how). A change that alters what the product does updates the area files it affects, and this file if the summary or index changes, in the same branch, so the spec always matches the code.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer, what needs doing next or what we charge for what we sell.

## The product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM, with a price list of what the business sells, that a small team shares on the web: a private Salesforce that does the everyday CRM essentials really well, and feels sharp, modern and professional.

- **Users.** A small sales team, using Accountable every day. Everyone signs in, works on the same records and can do everything. Each record shows who added it.
- **Other systems.** Supabase, for sign-in and the Postgres database. Accountable runs as one web service on a DigitalOcean droplet and needs an internet connection. In development it uses a local SQLite database and a local sign-in instead.
- **Sections.** Dashboard (the landing page), Organizations, Contacts, Deals, Pipeline and Products. A search box above every page finds any organization, contact, deal or active product, and a menu under the person's initials holds the theme and signing out.
- **Records.** Organizations (the companies we do business with), contacts (the people we deal with, including leads and customers; a lead is a contact with the lead status), deals (potential sales), activities (notes, calls and emails with a contact or deal, optionally with a follow-up) and products (what the business sells, with a unit price and a unit of measure; archived rather than deleted).

### Not in Accountable yet

Roles and permissions; a sign-up page, password reset, or signing in with Google or a magic link; a full history of changes; seeing other people's changes live; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; quotes and invoices, or products on deals; stock levels, product categories, variants, discounts or prices per customer; importing or exporting data.

## Areas

Each requirement has an ID, so tests and reviews can refer to it. The letter says which file it's in.

| File | IDs | What it covers |
|------|-----|----------------|
| [`docs/specs/general.md`](specs/general.md) | G1–G12 | Starting and seeding the app, saving, money, dates, light and dark mode, several people at once, when the backend can't be reached |
| [`docs/specs/users.md`](specs/users.md) | U1–U13 | Signing in and out, names, who added what, the user menu and the theme choice, and how they look |
| [`docs/specs/search.md`](specs/search.md) | F1–F7 | The top bar's search across organizations, contacts, deals and products, and how it looks |
| [`docs/specs/tables.md`](specs/tables.md) | T1–T6 | What the Organizations, Contacts, Deals and Products tables share: search, sorting, paging, row actions, and how they look |
| [`docs/specs/organizations.md`](specs/organizations.md) | O1–O3 | Organization fields, table columns and page |
| [`docs/specs/contacts.md`](specs/contacts.md) | C1–C5 | Contact fields, table columns, status filter and page, and moving a contact to another organization |
| [`docs/specs/deals.md`](specs/deals.md) | D1–D7 | Deal fields, stages and their probabilities, close dates, late deals, table columns and page |
| [`docs/specs/pipeline.md`](specs/pipeline.md) | P1–P14 | The board: columns, cards, totals, search, drag and drop, and how it looks |
| [`docs/specs/products.md`](specs/products.md) | R1–R8 | Product fields, unique names, prices and units, archiving and restoring, table columns and page, and how they look |
| [`docs/specs/activities.md`](specs/activities.md) | A1–A7 | Logging activities, the timeline and how it looks, follow-ups, stage-change entries |
| [`docs/specs/deleting.md`](specs/deleting.md) | X1–X5 | What deleting each kind of record does to the records linked to it |
| [`docs/specs/dashboard.md`](specs/dashboard.md) | B1–B8 | The headline figures, charts, sales funnel, follow-ups and recent activity, and how they look |
| [`docs/specs/sample-data.md`](specs/sample-data.md) | S1–S6 | What the sample data contains |
| [`docs/specs/architecture.md`](specs/architecture.md) | — | How the frontend, backend and database fit together, token and request checks, settings, deployment, libraries, frontend folders and routes |
| [`docs/specs/data-and-api.md`](specs/data-and-api.md) | — | The database tables and their rules, and every API endpoint |
| [`docs/specs/look-and-feel.md`](specs/look-and-feel.md) | — | Brand tokens, layout, sidebar and top bar, record pages, dialogs, messages, dark mode, formatting and accessibility |
| [`docs/specs/testing.md`](specs/testing.md) | — | What each test suite covers, resetting between tests, and the check by eye |

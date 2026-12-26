# Spec: Accountable

This spec describes Accountable as it stands today: what it does, the rules it follows and how it's built. This file is the summary and the index; the detail is in one file per area in `docs/specs/`, and together they are the spec. It is the authority on how the product behaves. The stack is in `docs/TECH_STACK.md`, and the look follows the brand skill (`.claude/skills/brand/`).

Each change to the product has its own folder, `docs/changes/<branch name>/`, with an `intent.md` (why and what) and a `plan.md` (how). A change that alters what the product does updates the area files it affects, and this file if the summary or index changes, in the same branch, so the spec always matches the code.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well, and feels sharp, modern and professional.

- **Users.** One salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- **Other systems.** None. Accountable runs locally and needs no internet connection.
- **Sections.** Dashboard (the landing page), Organizations, Contacts, Deals and Pipeline.
- **Records.** Organizations (the companies we do business with), contacts (the people we deal with, including leads and customers; a lead is a contact with the lead status), deals (potential sales) and activities (notes, calls and emails with a contact or deal, optionally with a follow-up).

### Not in Accountable yet

Sign-in, user accounts or several users; a record of who did what; access from beyond the computer it runs on; following the device's own dark mode setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Areas

Each requirement has an ID, so tests and reviews can refer to it. The letter says which file it's in.

| File | IDs | What it covers |
|------|-----|----------------|
| [`docs/specs/general.md`](specs/general.md) | G1–G11 | Starting and seeding the app, saving, money, dates, light and dark mode, when the backend can't be reached |
| [`docs/specs/tables.md`](specs/tables.md) | T1–T6 | What the Organizations, Contacts and Deals tables share: search, sorting, paging, row actions, and how they look |
| [`docs/specs/organizations.md`](specs/organizations.md) | O1–O3 | Organization fields, table columns and page |
| [`docs/specs/contacts.md`](specs/contacts.md) | C1–C5 | Contact fields, table columns, status filter and page, and moving a contact to another organization |
| [`docs/specs/deals.md`](specs/deals.md) | D1–D7 | Deal fields, stages and their probabilities, close dates, late deals, table columns and page |
| [`docs/specs/pipeline.md`](specs/pipeline.md) | P1–P14 | The board: columns, cards, totals, search, drag and drop, and how it looks |
| [`docs/specs/activities.md`](specs/activities.md) | A1–A7 | Logging activities, the timeline and how it looks, follow-ups, stage-change entries |
| [`docs/specs/deleting.md`](specs/deleting.md) | X1–X5 | What deleting each kind of record does to the records linked to it |
| [`docs/specs/dashboard.md`](specs/dashboard.md) | B1–B8 | The headline figures, charts, sales funnel, follow-ups and recent activity, and how they look |
| [`docs/specs/sample-data.md`](specs/sample-data.md) | S1–S4 | What the sample data contains |
| [`docs/specs/architecture.md`](specs/architecture.md) | — | How the frontend, backend and database fit together, request checks, libraries, frontend folders and routes |
| [`docs/specs/data-and-api.md`](specs/data-and-api.md) | — | The database tables and their rules, and every API endpoint |
| [`docs/specs/look-and-feel.md`](specs/look-and-feel.md) | — | Brand tokens, layout and sidebar, record pages, dialogs, messages, dark mode, formatting and accessibility |
| [`docs/specs/testing.md`](specs/testing.md) | — | What each test suite covers, resetting between tests, and the check by eye |

# Company settings

The business's own details, kept for the quotes and invoices that will use them. Nothing else in Accountable uses them yet.

- **K1** There is one set of settings for the whole team, kept in the database. Everyone who signs in sees the same ones and can change any of them.
- **K2** The fields, with spaces at either end removed from text:

| Field | Rules | If it's wrong |
|-------|-------|---------------|
| Company name | Required, up to 200 characters | "Enter the company name" |
| Address | Optional, several lines, up to 500 characters | |
| Email | Optional, but valid when given | "Enter a valid email address" |
| Phone | Optional, up to 50 characters | |
| Tax label | Optional free text, such as Sales tax or VAT, up to 50 characters | |
| Tax rate | Optional, a percentage from 0 to 100 with up to three decimal places, such as 8.875 | "Enter a tax rate from 0 to 100, with up to three decimal places" |
| Payment terms | Optional, a whole number of days from 0 to 365 | "Enter a whole number of days from 0 to 365" |
| Quote prefix, invoice prefix | Optional, up to 10 letters (A to Z, in capitals or not), digits and hyphens, such as QT- and INV-, kept as typed | "Use up to 10 letters, digits and hyphens" |

  Text that is too long says the most it can be, such as "Use up to 200 characters".

- **K3** A blank field means not set. A blank tax rate is kept distinct from 0%, and blank payment terms from 0 days, which means due on receipt.
- **K4** The page and the backend both check every value. If any is refused, nothing is saved, and each wrong field has its message.
- **K5** The page shows who last changed the settings and when: "Last changed by Dana Reyes on Jan 2, 2027 at 3:45 PM". The backend takes the person from the token and the time from its own clock, and the page shows the time in the browser's time zone. A name changed later shows here too (U10). Earlier values aren't kept.
- **K6** A new database starts with a made-up company's settings, along with the sample data (S6). A database that already has people or records when this feature arrives, such as the team's on Supabase, starts with every field blank, and the page says "Nobody has saved the settings yet." until the first save.
- **K7** A save sends only the fields the person changed, and the rest stay as they are in the database. If two people edit different fields at the same time, both changes are kept. If they change the same field, the last save wins (G12). After a save, the page shows everyone's saved values. New data that arrives while someone is typing doesn't replace what they typed.
- **K8** Leaving the page with unsaved changes, by a link, a search result or the browser's Back button, asks "Discard your changes?" as a form in a dialog does, and refreshing or closing the tab shows the browser's own warning. Signing out doesn't ask, and loses the changes.

## Screen

"Settings" in the user menu (U11) opens the page at `/settings`. It isn't in the sidebar, so no section is highlighted there.

- **Header.** The page title "Settings" on the left, with the K5 or K6 line below it in muted text, and a primary "Save" button on the right. Save is disabled until something changes, and while saving, when it says "Saving…" and the fields can't be edited.
- **Panels.** Two columns of surface panels with 24px gaps, each with an 18px title. On the left, "Company": company name, address (a text area), email and phone. On the right, "Tax" (label and rate) above "Quotes and invoices" (payment terms, quote prefix and invoice prefix). It keeps both columns at 1024px.
- **Fields.** Labels above and errors below, as in other forms, with "(optional)" on every field but the company name. The tax rate shows "%" and the payment terms "days" in muted text beside the input, and both numbers use tabular figures.
- **Saving.** A save says "Settings saved", updates the line under the title and leaves the person on the page. A refused save puts the focus on the first wrong field. If the save can't reach the backend, the page keeps what was typed and says the changes weren't saved (G9).
- **Loading.** Soft placeholders in the shape of the panels.

# Tables (Organizations, Contacts, Deals, Products)

- **T1** Each table has a search box that filters as you type, ignoring case, across the columns listed for it below.
- **T2** Clicking a column heading sorts by it. Clicking again reverses the order, and a third click goes back to the default order. The heading shows the direction.
- **T3** Each table pages its rows, 25 per page, with the page size selectable from 25, 50 and 100. It shows "Showing 1–25 of 312".
- **T4** Each table has a "New …" button that opens a form in a dialog. Each row has Edit and Delete actions (Edit and Archive or Restore on Products, see R4), and clicking the row opens the record's page.
- **T5** Delete always asks first in a dialog that names the record and says exactly what will happen to the linked records (see [Deleting](deleting.md)). Archiving a product doesn't ask (R4).
- **T6** A table with no rows, or no matches for a search, says so and offers to clear the search or add a record.

## Screen

**Tables** (mockup: `contacts.html`). The page title with a short count below it ("80 contacts · 19 customers") and the "New …" button on the right.
- Above the panel, the toolbar: the search box (pill, 320px wide, with a search icon and outline), then on Contacts the status filter as outlined pill toggles with counts; the selected one is Violet text on Periwinkle Wash. On Products, a "Show archived" toggle takes that place (see [Products](products.md#screen)).
- One outlined surface panel holds the table. Headings in muted text, label weight; the sorted one in the text color with a Violet text arrow. Rows 48px with a divider line between them, the hover surface on hover.
- The first column shows the name in label weight, with a 32px initials avatar on Contacts. Linked records (such as the organization) are Violet text links that open that record. Empty values show "—" in muted text, and a contact with no organization shows "No organization".
- On Deals, long names of deals, organizations and contacts wrap onto more lines, so nothing in the table is cut off. Two lines fit in a 48px row; the rare longer one makes its row taller.
- Status and stage show as pills. Row actions are icon buttons (pencil and bin, or an archive box in place of the bin on Products) with tooltips, on every row, faint until the row is hovered.
- The panel's footer shows "Showing 1–25 of 80" on the left, and "Rows per page" with the page buttons on the right.

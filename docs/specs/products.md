# Products

Products are what the business sells, each with its usual price. The list is the team's price list. Nothing else in Accountable uses it yet: deals keep their own value.

- **R1** Fields: name (required, up to 200 characters), description (optional, up to 10,000 characters), unit price (required, USD 0.00 to USD 10,000,000.00, in dollars and cents), unit (required, see R8). Spaces at either end of the name are removed.
- **R2** Two products can't share a name, ignoring case, accented letters included ("Support plan" matches "SUPPORT PLAN"). This holds when adding, editing and restoring, through the page or the API, and when two people save at the same moment. Archived products keep their names. The form says "Already used by another product", or "Already used by an archived product", under the name.
- **R3** The price is typed in dollars, with or without cents: 49.5 is saved as USD 49.50. A price with more than two decimal places is refused rather than rounded. It is stored and sent as a whole number of cents, and always shown with two decimals (see [Formatting](look-and-feel.md#formatting)).
- **R4** A product is either active or archived. A new one is active. Products are never deleted: Archive takes the place of Delete, and the API has no way to delete one. Archiving happens straight away, with no question first, because Restore undoes it. Restoring makes the product active again with everything as it was.
- **R5** Archived products are hidden from the table until "Show archived" is turned on, and from the top bar's search always. "Show archived" is off each time the page opens. An archived product's page still opens from its address, and it can be edited while archived. Editing doesn't restore it.
- **R6** Table columns: Name, Description, Unit price, Unit. Search covers name and description, among the products being shown. The default order is by name.
- **R7** Product page: the name, unit price with its unit, description, who added it (U9), and Edit with Archive or Restore. Archiving and restoring count as changes to the record (U8).
- **R8** The unit says what the price covers. It is one of: Each, Per hour, Per day, Per month, Per year, Per user per month or Per user per year. A new product starts as Each. The API refuses any other unit. Outside the table, where the unit has a column of its own, the price is always followed by it: "USD 49.50 per user per month", "USD 1,200.00 each".

## Screen

**Table.** It follows [Tables](tables.md#screen), with the title "Products", a count below it ("11 products · 2 archived", archived ones not in the first figure) and "New product" on the right.
- "Show archived" is an outlined pill toggle with the number archived, beside the search box. Turned on, it is Violet text on Periwinkle Wash, like the status filter on Contacts, and archived products join the others in the table.
- An archived product has an "Archived" pill after its name. Active ones have no pill, since most are active.
- A description stays on one line and ends in "…" when it doesn't fit. The product page shows all of it. Unit prices are right-aligned in tabular figures.
- The row actions are Edit (pencil) and Archive (archive box), or Restore (archive box with an upward arrow) on an archived product.

**Product page.** One header panel, as on the other record pages: the name as the title, the "Archived" pill when it applies, the unit price with its unit and the description as label and value pairs, "Added by Dana Reyes", and Edit and Archive or Restore as outlined pills. A product has no linked records or timeline, so there is nothing below the panel.

**Form.** A dialog titled "New product" or "Edit product" with Name, Unit price (USD) and Unit (a list) side by side, and Description. A new one is saved with "Add product", which says "Product added"; saving an edit says "Product saved". Archiving and restoring say "Product archived" and "Product restored".

**Archived pill.** Canvas with a disabled-border outline and Text color, the same as the Lost pill: an archived product is out of use, and Alert is kept for problems.

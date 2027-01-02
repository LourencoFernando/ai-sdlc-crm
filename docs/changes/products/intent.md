# Intent: products

## Problem

Accountable knows our deals but not what we sell. Prices live in people's heads and old emails, so the same thing gets quoted at different prices.

## Proposed outcome

A Products section lists what the business sells. Each product has a name, a description, a unit price and whether it's active or archived. Anyone on the team can add, edit, search for and archive products. This is the price list that quotes and invoices will use later.

## Constraints

- Prices are in US dollars and cents, shown with the currency code like all other money in the app, such as USD 49.50, and are stored as whole cents, never as decimals. Deal values stay in whole dollars.
- A product's name is required and unique, ignoring case.
- Products are archived rather than deleted. Active and archived are one state, not two: a product is active until it's archived, and restoring it makes it active again. Archived products are hidden unless you choose to see them, and archiving can be undone.
- Each product records who added it and who last changed it, like every other record.
- The sample data includes about a dozen products with realistic prices that fit the sample deals, such as licenses, support plans and training days, with one or two archived, so the section looks full from the first visit.
- The search box in the top bar finds products too.
- Every unit test, old and new, runs in under a second on this computer, because CI runs on a much slower machine.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Using products on deals, quotes or invoices.
- Stock levels, categories, units of measure or variants.
- Price lists per customer, or discounts.
- A script that empties the database without reloading the sample data.

## Success criteria

1. npm run check passes.
2. A product can be added, edited, found with the search box, archived and restored.
3. Prices show in dollars and cents, such as USD 49.50, everywhere they appear.
4. Two products can't share a name, whatever the case, through the page or the API.
5. The sample data has products, and npm run seed clears all products and loads the sample ones again.

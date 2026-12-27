# Pipeline

- **P1** Six columns in stage order: New, Qualified, Proposal, Negotiation, Won, Lost. Each column header shows its name, number of deals and total value, and the open columns also show their expected revenue.
- **P2** Above the board: the total value and expected revenue of all open deals, the number of open deals, and a pill with the number running late. Won and Lost are left out.
- **P3** Each card shows the deal's name, organization, value, probability, close date, the main contact's initials, and a "Late" pill when it's late. Clicking a card opens the deal.
- **P4** Dragging a card to another column changes its stage (with D2, D3 and D7). Dragging within a column changes its place. A card can be dropped at any position, and its place is saved, so it's the same after a refresh.
- **P5** All totals update as soon as a card is dropped, before the server answers. If saving fails, the card goes back and an error message says so.
- **P6** Each open column (New, Qualified, Proposal, Negotiation) has an "Add deal" button that opens the deal form with that stage chosen. The new deal goes to the top of the column. Won and Lost have none: a deal reaches them by moving there, which sets its close date (D3).
- **P7** Cards can also be moved with the keyboard (focus, Space to pick up, arrows, Space to drop).
- **P8** A search box above the board filters the cards by deal name, organization or contact as you type. The totals still count every open deal. Cards can still be dragged while the board is filtered (see P11).
- **P9** Won and Lost are narrower columns showing a compact line per deal (name and short value), in their board order like any column, the first 10 and then "Show all 26", which lists the rest in the column. A deal that reaches Won or Lost from its form goes to the top, so the newest usually come first; one dragged there stays where it was dropped.

## Drag and drop

Drag and drop is the heart of the board, so it's specified in detail.

- **P10 Picking up.** The whole card is the handle. A drag starts once the pointer has moved 6px, so a plain click still opens the deal. While dragging, a copy of the card follows the pointer (lifted, slightly tilted), and the space it left stays open as a placeholder. Escape, or dropping outside every column, cancels: the card goes back and nothing is sent.
- **P11 Where it lands.** The drop place shows as a dashed Violet outline between cards, and the cards around it move aside smoothly. Empty columns accept a drop. Over a column header the card goes to the top; over the space below the last card it goes to the end. The place is always worked out in the column's full list: with a search on (P8), or with only the first 10 of Won or Lost showing (P9), the card lands right after the visible card above the drop place. Dropping a card back where it started sends nothing.
- **P12 Scrolling while dragging.** Near the left or right edge of the board it scrolls sideways, and near the top or bottom of a long column, or of the page, it scrolls up or down.
- **P13 Saving.** Each drop sends one `move` with the card's stage, its index in the full column and today. The board shows the new place and totals at once (P5). Moves are saved one at a time in the order they were made, so quick moves never arrive out of order. Moves made by different people at the same moment are applied one after the other, so two cards never end up in the same place. The server answers with the order of both columns, and the board takes that as the truth. If a move fails, the board reloads from the server and a message says "Couldn't move Acme renewal. The board has been refreshed."
- **P14 Announcements.** A screen reader hears each step, in plain words: "Picked up Acme renewal in Proposal", "Over Negotiation, position 2 of 5", "Moved Acme renewal to Negotiation, position 2", "Move cancelled".

## Screen

**Pipeline** (mockup: `pipeline.html`). Below the title, a toolbar with the search box (P8) on the left and the open totals on the right (P2).
- Six columns on the canvas. The four open ones are at least 280px wide and grow to fill the width. Won and Lost are narrower (P9).
- Each column starts with a header card in its stage's pastel (Lost is the surface color with an outline) showing the stage name, count, total value and "Expected USD …". On open columns, a thin bar shows expected revenue as a share of the value, in the stage's chart color. Won says "All time" and Lost says "Not counted in totals".
- Cards are surface-colored, 16px radius, outlined. Each shows the name, the organization, the value and probability, a thin probability bar in the stage's chart color, the close date with a calendar icon, and the contact's initials. A late card has a Late pill at the top right and its date in Alert.
- Open columns end with a dashed-outline "Add deal" button.
- A card being dragged lifts with `--shadow-lifted` and a slight tilt, and the drop place shows as a dashed Violet outline.

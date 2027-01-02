# Look and feel

The look follows the brand skill and its `DESIGN.md`, which take priority over any general design guidance. The brand's Avoid and Tone sections take priority over `DESIGN.md`.

The mockups are in `docs/mockups/2-pipeline-first/` (dashboard, pipeline and contacts, light mode) and `docs/mockups/3-dark-mode/` (the same screens with the token names and the Dark mode switch, dark by default; `?theme=light` shows light mode), and the Screens section below and the Screen sections of the dashboard, tables, pipeline, activities, users, settings and search files describe them. The mockups come from before the top bar, so they lack it and still show the Dark mode switch in the sidebar. Where a mockup and this spec disagree, the spec wins.

## Brand reference

Colors, type, sizes, radii, shadows, components, chart styling and the stage and status colors all come from the brand reference, `.claude/skills/brand/DESIGN.md`, for both modes. `frontend/src/styles/tokens.css` is a copy of its CSS custom properties: the light values on `:root` and the dark values on `:root[data-theme="dark"]`, which redefines the same tokens and nothing else.

Components use the tokens, never raw values. No color, including a see-through one such as the dialog backdrop or a hover darkening, is written anywhere else, and no component chooses a color by mode, so switching the mode only switches which values the tokens hold. There are two kinds of color token:

- **Role tokens**, named for what they do, so the name stays true in both modes: `--color-text`, `--color-text-muted`, `--color-text-faint`, `--color-canvas`, `--color-surface`, `--color-surface-raised`, `--color-surface-hover`, `--color-border` and its variants, `--color-divider`, `--color-violet-text`, `--color-on-fill`, `--color-inverse`, `--color-backdrop` and others in the reference.
- **Hue tokens**, named for their hue, with a value for each mode: the pastels (`--color-mint`, `--color-sky`, `--color-lavender`…), the chart colors (`--color-ocean`, `--color-forest`…), Violet and Alert.

In short:

- **Surfaces:** a canvas (light `#f5f6f8`, dark `#14151b`) with surface panels (24px radius) and pipeline cards (16px radius), each with a 1px Border outline on all sides instead of a soft shadow. Dialogs, menus and chart tooltips sit on the raised surface.
- **Type and sizes:** set for a data-heavy app. Poppins throughout; 14px body and table cells, 18px panel titles, 28px page titles, 40px weight 300 headline figures; tabular figures for numbers; 40px controls and 48px table rows.
- **Actions:** violet pill buttons, 40px high, or 32px in toolbars, table rows and pipeline columns, with white text in both modes. Delete confirmations use the Alert fill pill.
- **Meaning by color:** each stage and status has a pastel pill and a chart color, per the reference's stage and status table. In dark mode each pastel is a deep tint of the same hue. Alert, with Alert Wash for pills, is used only for late, overdue, errors and delete.
- **Contrast:** Violet text for violet text and links; faint text only for placeholders and disabled icons; chart colors all at least 3:1 on the surface.
- **Avoid:** no border on one edge of a panel (late deals get a pill, not a stripe), no edge line on the sidebar or across the top of the page, and no gradient fills anywhere. The logo is a solid Violet ring beside the wordmark in the text color.

## Layout

- A surface sidebar, fixed on the left and 240px wide, holds the Accountable logo, a primary "New deal" button, then Dashboard, Organizations, Contacts, Deals and Pipeline, each with an icon. The current section is shown in Violet text with a Periwinkle Wash pill behind it. A "Collapse menu" button at the bottom shrinks it to 72px, showing icons only with tooltips; the choice is remembered per browser.
- A top bar runs across the top of the content, with the search box on the left (see [Search](search.md)) and the user menu's initials button on the right (see [Users](users.md)). It sits straight on the canvas with 16px above and below and the same 32px side padding as the page, with no background, outline or line of its own, and scrolls away with the page.
- Content fills the width beside the sidebar, with 32px side padding. Pipeline columns grow to fill the width and the board scrolls sideways if they don't fit.
- Below the top bar, every page starts with its title on the left and its main action (a violet pill, or an outlined one on the dashboard) on the right.

## Screens

The dashboard, tables, timeline, pipeline, sign-in, user menu, company settings and search screens are in their own area files.

**Record pages.** A header panel with the record's name as the page title, its key facts as label and value pairs, "Added by Dana Reyes" in muted text below them, its status or stage pill, and Edit and Delete. Below it, two columns: on the left, the linked records (contacts and deals as compact lists); on the right, the timeline with "Log activity" at the top.

**Dialogs.** Forms and confirmations open in a centered dialog on the raised surface with a 24px radius, `--shadow-overlay`, a dimmed backdrop, and Cancel (outlined pill) and the main action (filled pill) bottom right. A delete confirmation uses an Alert fill "Delete" button and lists the effects as plain sentences.

**Unsaved changes.** Closing a form that has changes, with Cancel, Escape, the close button or a click on the backdrop, asks "Discard your changes?" with "Keep editing" (outlined pill, focused) and "Discard" (Alert pill). "Keep editing" or Escape puts the focus back where it was before the question. A form with no changes closes straight away. Leaving the page or refreshing with a form open and changed shows the browser's own leave warning. The company settings are a form on a page rather than in a dialog, so going to another page asks the same question (K8).

**Feedback.** Saving shows a short message in the corner ("Deal saved"), with no exclamation marks. Form errors appear under their field in Alert red. Saved messages and tooltips use the inverse colors. Loading shows soft placeholders in the divider color, in the shape of the content.

## Dark mode

The design, here and in the other area files, holds in both modes: dark mode keeps the same layout, sizes, type, radii, components and Avoid rules, and changes only the values the color tokens hold. The values and their checked contrast pairs are in the brand reference, and `docs/mockups/3-dark-mode/` shows them on the dashboard, pipeline and contacts. The theme is chosen in the user menu (U12).

- **Surfaces:** a near-black blue-gray canvas `#14151b`, with panels, cards and the sidebar one step lighter (`#1d1e27`) and dialogs, menus and chart tooltips a step lighter again (`#262834`). Each keeps its 1px outline (`#3b3e4f`) on all sides. The sidebar is told apart from the canvas by its color, with no edge line.
- **Text:** near-white `#e7e8ef` for primary text and `#a4a8bb` for muted text. Neither mode uses pure black or pure white for text.
- **Violet:** primary buttons stay filled Violet `#6161ff` with white text. Violet text, links, the current navigation item, avatar initials and the focus ring use a lighter violet, `#a9a9ff`.
- **Meaning by color:** each pastel becomes a deep tint of its hue, with near-white text, so a Proposal pill, a Mint call badge or the Lavender follow-ups panel is still recognisable without glare. Alert text and marks become `#ff7088`, on a deep Alert Wash for pills; Delete buttons keep the `#c4314b` fill with white text.
- **Charts:** the chart colors are brighter versions of the same hues (Ocean, Ultra Violet, Ember, Forest), all at least 3:1 on the dark surface. Gridlines, axis labels, points and tooltips use the same tokens as in light mode, so they follow the mode.
- **Shadows and backdrop:** the shadow tokens are deeper, so dragged cards, menus, dialogs and toasts keep a visible lift, and the dialog backdrop is black at 60%. The overlay shadow also draws a 1px ring in the border color, so a dialog or list on top of another dialog keeps a visible edge.
- **Browser controls:** the tokens set the page's color scheme, so scrollbars, checkboxes and other native controls follow the mode.
- **Logo:** the ring stays solid Violet and the wordmark uses the text color.

## Formatting

- **Money:** `USD 12,500`, whole dollars, using `Intl.NumberFormat("en-US", { style: "currency", currency: "USD", currencyDisplay: "code", maximumFractionDigits: 0 })`. Short form on charts and pipeline columns: `USD 1.2M`, `USD 85K`.
- **Dates:** `Nov 20, 2026` in tables and record details. Pipeline cards, timelines, follow-ups and recent activity leave out the year when it's the current one: `Nov 20`. On timelines and follow-ups, add "Today", "Tomorrow" or "3 days overdue" where it helps.
- **Times:** only on the company settings, after the date: `Jan 2, 2027 at 3:45 PM`.
- **Percentages:** `75%`. A tax rate shows up to three decimal places, without trailing zeros: `8.875%`, `8%`.
- **Labels:** short, in sentence case, in plain business English: "New deal", "Log activity", "Mark done", "No deals match your search".

## Accessibility

- In both modes, text meets 4.5:1 contrast and chart marks 3:1, using only the pairs in the reference's Contrast section for that mode.
- The user menu's button is named "Your menu, Dana Reyes", and Light, Dark and System are a group of radio items that report which is chosen. The search box is named, says how many results it found, and announces the highlighted one. The sign-in fields have labels a password manager recognises, and errors are announced.
- Every control can be used with the keyboard, focus shows as a 2px Violet text ring, and the pipeline supports keyboard moves (P7).
- The collapsed sidebar keeps an accessible name and a tooltip on every icon, and its toggle reports whether it's expanded.
- Status is never shown by color alone: pills carry words, and charts have labels.

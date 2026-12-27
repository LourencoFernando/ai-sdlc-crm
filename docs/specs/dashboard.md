# Dashboard

- **B1** Four headline figures:
  - **Won this month**: revenue won from deals with a close date this month, compared with the whole of last month.
  - **Deals won**: the number of deals won this month.
  - **Open pipeline**: total value of open deals, with the number of open deals.
  - **Expected revenue**: the sum of value × probability over open deals.

  Under the page title, a line gives the number of overdue follow-ups and of late deals: "5 follow-ups overdue and 4 deals running late".
- **B2** **Revenue won** (line chart): revenue won per month over the last 12 months, the current month included, with the 12-month total and number of deals won.
- **B3** **Deals won and lost** (bar chart): the number won and lost per month over the same 12 months, as grouped bars.
- **B4** **Sales funnel**: one step per open stage plus Won, each as wide as the total value of the deals at that stage or beyond, labelled with that value, the number of deals and the share kept from the step before ("62%"). Lost is left out.
- **B5** **Pipeline by stage**: one block per open stage in a row, wider the larger its share of the open value but never too narrow for its text, showing the stage name, its value, number of deals and expected revenue. It links to the Pipeline board. Won and Lost are left out.
- **B6** **Follow-ups**: two tabs, Overdue (oldest first) and Due soon (soonest first), each with its count. Overdue is shown first when it has any, otherwise Due soon. Each follow-up has its checkbox, description, a link to its contact or deal, and its date as a pill.
- **B7** **Recent activity**: the 10 newest activities and stage changes, each with the name of who added it and linking to its record.
- **B8** Every figure is calculated from the data when the dashboard loads, so it reflects a deal just won or a follow-up just added.

## Screen

**Dashboard** (mockup: `dashboard.html`). The page title, today's date and the overdue and late line (B1), with "Log activity" on the right as an outlined pill, because "New deal" in the sidebar is the page's violet action.
- First row: one wide panel. On the left, the four headline figures in a 2 × 2 grid, each with a small muted label, the figure in weight 300 and a line below, such as "USD 4,600 more than October" in Forest, or in Alert when it's lower. On the right, Pipeline by stage (B5): blocks in each stage's pastel with a dot in its chart color, and a line saying that wider blocks hold more of the open value and that Won and Lost are not counted. Below 1200px the blocks go under the figures.
- Second row: a "Last 12 months" panel, two thirds wide, with Revenue won (line chart) above Deals won and lost (grouped bars, Forest and muted text). Beside it, the Follow-ups panel (B6) on a Lavender background with a Lavender border outline, its tabs as a segmented control, and each follow-up on a surface card.
- Third row, side by side: the Sales funnel as tapering steps in the stage chart colors, with stage names on the left and values on the right; and Recent activity, each entry with its pastel badge, description, link, who added it and date.
- The last point of Revenue won has its value to its right, in the short form, clear of the line.
- Charts follow the reference's Charts section.

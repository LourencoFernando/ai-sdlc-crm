# Deals

- **D1** Fields: name (required), organization (required), main contact (optional; the list only offers contacts of the chosen organization, and clears if the organization changes), stage, value (USD, 0 or more, whole dollars), probability (0–100, whole percent), expected or actual close date (required).
- **D2** Each stage has a usual probability of close: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100% and Lost 0%. A new deal takes its stage's usual probability. Changing the stage, on the form or on the board, sets the probability to the new stage's usual one. A probability edited by hand is kept until the stage next changes. When one save changes both the stage and the probability, the probability sent wins, because the form has already filled in the new stage's probability and the user may have changed it.
- **D3** Moving to Won or Lost sets the close date to today. It can be edited afterwards. Won and Lost deals are no longer open. A won or lost deal that is reopened keeps its close date, which the user can edit.
- **D4** A deal is **late** when it's open (not Won or Lost) and its close date is before today. A late deal shows a red "Late" pill in the table and on its pipeline card, and its close date is in Alert red.
- **D5** Table columns: Name, Organization, Main contact, Stage, Value, Probability, Expected revenue (value × probability), Close date. Search covers name, organization and contact.
- **D6** Deal page: the details, who added it (U9), links to the organization and main contact, and the timeline.
- **D7** Every change of stage, from the form or the board, adds a timeline entry, "Moved from Proposal to Negotiation", dated today, which also appears in the dashboard's recent activity.

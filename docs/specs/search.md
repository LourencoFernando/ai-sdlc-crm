# Search

The search box in the top bar finds any organization, contact or deal from any page. The search boxes on the tables (T1) and the pipeline (P8) are separate: they filter only what is on their page.

- **F1** It matches part of an organization's name, a contact's full name ("dana rey" finds Dana Reyes) or a deal's name. It matches nothing else, such as emails or notes.
- **F2** It ignores case, accented letters included ("É" matches "é"), and spaces at either end. Characters such as `%` and `_` are matched as typed.
- **F3** Results appear as the person types, from 2 characters on, and always belong to the text now in the box, even when an earlier answer arrives late.
- **F4** Results are grouped as Organizations, Contacts and Deals, with up to 5 in each. Names that start with the text come first, then the rest, each in alphabetical order. A group with more says "5 of 12 shown. Type more to narrow it down." A group with none is left out.
- **F5** Choosing a result opens its page, closes the list and clears the box.
- **F6** With no matches, it says "Nothing matches "acme"." If the search fails, it says "Search didn't work. Try again."
- **F7** The arrow keys move through the results, Enter opens the highlighted one, and Escape closes the list. The first result is highlighted to start with.

## Screen

The box is a 40px pill, 400px wide, on the surface color with a 1px Border outline, a search icon and the placeholder "Search organizations, contacts and deals". The results open below it at the same width, on the raised surface with a 12px radius and `--shadow-overlay`. Each group has a small muted label. Each result shows its section's icon, its name in label weight, and a second line in muted text: the industry for an organization, and the organization for a contact or a deal. A deal also shows its stage pill on the right. The highlighted result has the hover surface.

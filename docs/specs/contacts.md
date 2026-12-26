# Contacts

- **C1** Fields: first name and last name (required), email (optional, but valid and unique when given), phone, job title, organization (optional, searchable select), status (Lead, Qualified or Customer; new contacts default to Lead). The status changes only when someone edits it: winning a deal doesn't make its contact a customer.
- **C2** Table columns: Name, Organization, Job title, Email, Phone, Status. Search covers name, email, organization and job title.
- **C3** A status filter above the table: All, Leads, Qualified, Customers, each with its count. It works together with search.
- **C4** Contact page: the details, who added it (U9), a link to the organization, the deals where this contact is the main contact, and the timeline.
- **C5** Moving a contact to another organization (or to none) while it's the main contact of deals asks first, says which deals will lose this contact as their main contact, and then unlinks them. The form gets the list from the organization-change preview, and the PATCH carries `confirmUnlink: true`. Without it, the backend refuses with 409 and the same list.

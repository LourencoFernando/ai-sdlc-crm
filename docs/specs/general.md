# General

- **G1** `npm run dev` starts the backend and frontend together on Mac, Linux and Windows. It prints the address to open, and the app opens on the Dashboard.
- **G2** The app needs no internet connection: no fonts, scripts or data come from outside. Poppins is bundled from npm (`@fontsource/poppins`).
- **G3** Every change is saved to the SQLite database as soon as it's made, and survives a browser refresh and an app restart.
- **G4** `npm run seed` replaces all data with fresh sample data. The app fills a new, empty database with sample data by itself.
- **G5** `npm test` runs the frontend, backend and end-to-end tests against a database of their own and fails if any test fails.
- **G6** There is no sign-in or phone layout. The layout works from 1280px wide and still works at 1024px.
- **G7** Money is in US dollars and always shown with its currency (see [Formatting](look-and-feel.md#formatting)).
- **G8** There are no errors in the browser's console during normal use.
- **G9** If the frontend can't reach the backend, the page says "Can't reach Accountable. Check that it's running." with a Retry button, instead of showing empty or broken screens. A failed save keeps what the user typed and says the change wasn't saved.
- **G10** Every date is a calendar date with no time zone, and "today" is the date on the computer running the browser. The frontend sends today's date with requests that depend on it (creating or saving a deal, moving a card, the dashboard figures), so the backend and the browser always agree.
- **G11** The app has a light mode and a dark mode, switched with the "Dark mode" switch in the sidebar (see [Layout](look-and-feel.md#layout)). Light mode is the default, whatever the device's own setting. The choice is remembered per browser, survives a refresh and an app restart, and is applied before the page first appears, so a page in dark mode never flashes light while it loads. Every section, dialog, menu, tooltip, message, chart and loading placeholder follows the mode (see [Dark mode](look-and-feel.md#dark-mode)).

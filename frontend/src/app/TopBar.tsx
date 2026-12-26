import { GlobalSearch } from '../features/search/GlobalSearch';

/** Runs across the top of every page's content and scrolls away with it. */
export function TopBar() {
  return (
    <header className="topbar">
      <GlobalSearch />
    </header>
  );
}

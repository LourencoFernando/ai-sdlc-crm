import { GlobalSearch } from '../features/search/GlobalSearch';
import { UserMenu } from '../features/users/UserMenu';

/** Runs across the top of every page's content and scrolls away with it. */
export function TopBar() {
  return (
    <header className="topbar">
      <GlobalSearch />
      <UserMenu />
    </header>
  );
}

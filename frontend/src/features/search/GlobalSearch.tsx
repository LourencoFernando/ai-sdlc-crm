import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Briefcase, Building2, Package, Search, Users, type LucideIcon } from 'lucide-react';
import type { SearchResults } from '../../api/search';
import { StagePill } from '../../components/Pills';
import { priceWithUnit } from '../products/units';
import { useSearch } from './use-search';
import './search.css';

interface Result {
  to: string;
  name: string;
  detail: string | null;
  icon: LucideIcon;
  pill?: ReactNode;
}
interface Group {
  label: string;
  total: number;
  results: Result[];
}

const LABEL = 'Search by name';

/** The box in the top bar that finds any record from any page (docs/specs/search.md). */
export function GlobalSearch() {
  const id = useId();
  const navigate = useNavigate();
  const [typed, setTyped] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const { text, asked, results, failed } = useSearch(typed);
  const listRef = useRef<HTMLDivElement>(null);

  const groups = results ? toGroups(results) : [];
  const choices = groups.flatMap((g) => g.results);
  const shown = open && asked;
  const last = Math.max(choices.length - 1, 0);
  const highlighted = Math.min(active, last);

  useEffect(() => {
    if (shown) listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [shown, highlighted]);

  function choose(result: Result | undefined) {
    if (!result) return;
    setTyped('');
    setOpen(false);
    void navigate(result.to);
  }

  function onKeyDown(e: KeyboardEvent) {
    const actions: Record<string, () => void> = {
      ArrowDown: () => (shown ? setActive(Math.min(highlighted + 1, last)) : setOpen(true)),
      ArrowUp: () => setActive(Math.max(highlighted - 1, 0)),
      Enter: () => shown && choose(choices[highlighted]),
      Escape: () => setOpen(false),
    };
    // While typing accented or other composed letters, these keys belong to the keyboard's own list.
    if (!actions[e.key] || e.nativeEvent.isComposing) return;
    e.preventDefault();
    actions[e.key]();
  }

  let position = 0;
  return (
    <div className="search global-search" role="search">
      <Search aria-hidden="true" />
      <input
        role="combobox"
        aria-label={LABEL}
        aria-expanded={shown && choices.length > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={shown && choices.length > 0 ? `${id}-${highlighted}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={LABEL}
        value={typed}
        onChange={(e) => {
          setTyped(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {/* Always there, so screen readers announce what changes inside it. */}
      <p className="visually-hidden" role="status">
        {shown && results && (choices.length > 0 ? summary(groups) : nothing(text))}
      </p>
      {shown && (
        // Pressing anywhere in the list, its scrollbar included, keeps the focus in the box.
        <div className="search-pop" onMouseDown={(e) => e.preventDefault()} role="presentation">
          <SearchMessage text={text} failed={failed} found={results ? choices.length : null} />
          <div id={`${id}-list`} role="listbox" aria-label="Results" ref={listRef} hidden={choices.length === 0}>
            {groups.map((group) => (
              <div key={group.label} role="group" aria-label={group.label} className="search-group">
                <p className="search-label" aria-hidden="true">
                  {group.label}
                </p>
                {group.results.map((result) => {
                  const index = position++;
                  return (
                    <ResultRow
                      key={result.to}
                      id={`${id}-${index}`}
                      result={result}
                      active={index === highlighted}
                      onPoint={() => setActive(index)}
                      onChoose={() => choose(result)}
                    />
                  );
                })}
                {group.total > group.results.length && (
                  <p className="search-more" aria-hidden="true">
                    {more(group)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** What stands in for the results: nothing found, a failure, or an answer still on its way (F6). */
function SearchMessage({ text, failed, found }: { text: string; failed: boolean; found: number | null }) {
  if (failed) {
    return (
      <p className="search-message" role="alert">
        Search didn't work. Try again.
      </p>
    );
  }
  if (found === null) return <p className="search-message">Searching…</p>;
  if (found > 0) return null;
  return (
    <p className="search-message" aria-hidden="true">
      {nothing(text)}
    </p>
  );
}

function ResultRow({
  id,
  result,
  active,
  onPoint,
  onChoose,
}: {
  id: string;
  result: Result;
  active: boolean;
  onPoint: () => void;
  onChoose: () => void;
}) {
  const { icon: Icon, name, detail, pill } = result;
  return (
    // The keyboard works from the box, which keeps the focus and points here with aria-activedescendant.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    <div
      id={id}
      role="option"
      tabIndex={-1}
      aria-selected={active}
      data-active={active}
      className="search-result"
      onMouseMove={onPoint}
      onClick={onChoose}
    >
      <Icon aria-hidden="true" />
      <span className="search-text">
        <span className="search-name truncate">{name}</span>
        {detail && <span className="muted small truncate">{detail}</span>}
      </span>
      {pill}
    </div>
  );
}

function toGroups({ organizations, contacts, deals, products }: SearchResults): Group[] {
  const groups: Group[] = [
    {
      label: 'Organizations',
      total: organizations.total,
      results: organizations.results.map((o) => ({
        to: `/organizations/${o.id}`,
        name: o.name,
        detail: o.industry,
        icon: Building2,
      })),
    },
    {
      label: 'Contacts',
      total: contacts.total,
      results: contacts.results.map((c) => ({
        to: `/contacts/${c.id}`,
        name: c.name,
        detail: c.organization?.name ?? null,
        icon: Users,
      })),
    },
    {
      label: 'Deals',
      total: deals.total,
      results: deals.results.map((d) => ({
        to: `/deals/${d.id}`,
        name: d.name,
        detail: d.organization.name,
        icon: Briefcase,
        pill: <StagePill stage={d.stage} />,
      })),
    },
    {
      label: 'Products',
      total: products.total,
      results: products.results.map((p) => ({
        to: `/products/${p.id}`,
        name: p.name,
        detail: priceWithUnit(p),
        icon: Package,
      })),
    },
  ];
  return groups.filter((g) => g.results.length > 0);
}

const nothing = (text: string) => `Nothing matches "${text}".`;

const more = ({ results, total }: Group) => `${results.length} of ${total} shown. Type more to narrow it down.`;

const summary = (groups: Group[]) =>
  groups.map((g) => `${g.label}: ${g.total > g.results.length ? more(g) : `${g.total}.`}`).join(' ');

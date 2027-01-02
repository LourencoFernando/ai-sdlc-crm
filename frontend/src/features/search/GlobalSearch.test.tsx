import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SearchResults } from '../../api/search';
import { mockFetch, renderApp } from '../../test/render';
import { GlobalSearch } from './GlobalSearch';

const none = { total: 0, results: [] };
const nothing: SearchResults = { organizations: none, contacts: none, deals: none, products: none };
const acme = { id: 1, name: 'Acme' };
const found: SearchResults = {
  organizations: { total: 1, results: [{ ...acme, industry: 'Software' }] },
  contacts: { total: 1, results: [{ id: 10, name: 'Dana Acton', organization: null }] },
  deals: { total: 12, results: [{ id: 7, name: 'Acme renewal', organization: acme, stage: 'proposal' }] },
  products: none,
};

const box = () => screen.getByRole('combobox', { name: 'Search by name' });
const type = (value: string) => fireEvent.change(box(), { target: { value } });
const press = (key: string) => fireEvent.keyDown(box(), { key });
/** Lets the pause after typing pass, and the answer arrive. */
const settle = async () => {
  await act(() => vi.advanceTimersByTimeAsync(200));
  await act(() => vi.advanceTimersByTimeAsync(10));
};
const highlighted = () => screen.getByRole('option', { selected: true });

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function open(answer: () => { status?: number; body?: unknown } | 'network' = () => ({ body: found })) {
  const { calls } = mockFetch({ 'GET /search': answer });
  return { calls, ...renderApp(<GlobalSearch />) };
}

describe('the search box (F1–F7)', () => {
  it('searches from 2 characters on, once the typing pauses', async () => {
    const { calls } = open();
    type(' a ');
    await settle();
    expect(calls).toEqual([]);
    expect(screen.queryByText('Searching…')).not.toBeInTheDocument();

    type('ac');
    type('acm');
    type('a&b ');
    await settle();
    expect(calls.map((c) => c.path)).toEqual(['/search?q=a%26b']);
  });

  it('groups the results, with a second line, the stage, and how many more there are', async () => {
    open();
    type('ac');
    await settle();
    const organizations = screen.getByRole('group', { name: 'Organizations' });
    expect(within(organizations).getByRole('option', { name: /Acme.*Software/ })).toBeInTheDocument();
    const deals = screen.getByRole('group', { name: 'Deals' });
    expect(within(deals).getByRole('option')).toHaveTextContent('Acme renewalAcmeProposal');
    expect(within(deals).getByText('1 of 12 shown. Type more to narrow it down.')).toBeInTheDocument();
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(
      'Organizations: 1. Contacts: 1. Deals: 1 of 12 shown. Type more to narrow it down.',
    );
  });

  it('leaves out a group with nothing in it', async () => {
    open(() => ({ body: { ...nothing, deals: found.deals } }));
    type('ac');
    await settle();
    expect(screen.getAllByRole('group')).toHaveLength(1);
  });

  it('shows a product with its price and unit, and opens it', async () => {
    const training = { id: 3, name: 'Training day', unitPriceCents: 145_000, unit: 'day' as const };
    const { router } = open(() => ({ body: { ...nothing, products: { total: 1, results: [training] } } }));
    type('tr');
    await settle();
    const products = screen.getByRole('group', { name: 'Products' });
    expect(within(products).getByRole('option')).toHaveTextContent('Training dayUSD 1,450.00 per day');
    press('Enter');
    await settle();
    expect(router.state.location.pathname).toBe('/products/3');
  });

  it('ignores a late answer to an earlier text', async () => {
    const answers: Record<string, (r: Response) => void> = {};
    vi.stubGlobal('fetch', (url: string) => new Promise((resolve) => (answers[url.split('q=')[1]] = resolve)));
    const reply = (text: string, body: SearchResults) => act(async () => answers[text](Response.json(body)));
    renderApp(<GlobalSearch />);
    type('ac');
    await settle();
    type('acme');
    await settle();
    await reply('acme', { ...nothing, organizations: found.organizations });
    await reply('ac', { ...nothing, contacts: found.contacts });
    await settle();
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['AcmeSoftware']);
  });

  it('moves through the results with the arrow keys, stopping at each end, and opens one with Enter', async () => {
    const { router } = open();
    type('ac');
    await settle();
    expect(highlighted()).toHaveTextContent('Acme');
    expect(box()).toHaveAttribute('aria-activedescendant', highlighted().id);
    press('ArrowUp');
    expect(highlighted()).toHaveTextContent('AcmeSoftware');
    for (let i = 0; i < 5; i++) press('ArrowDown');
    expect(highlighted()).toHaveTextContent('Acme renewal');
    press('ArrowUp');
    press('Enter');
    await settle();
    expect(router.state.location.pathname).toBe('/contacts/10');
    expect(box()).toHaveValue('');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });

  it('highlights the first result even if the arrow keys were pressed while searching', async () => {
    const { router } = open();
    type('ac');
    expect(screen.getByText('Searching…')).toBeInTheDocument();
    press('ArrowDown');
    press('ArrowDown');
    await settle();
    expect(highlighted()).toHaveTextContent('AcmeSoftware');
    expect(box()).toHaveAttribute('aria-activedescendant', highlighted().id);
    press('Enter');
    await settle();
    expect(router.state.location.pathname).toBe('/organizations/1');
  });

  it('opens a clicked result', async () => {
    const { router } = open();
    type('ac');
    await settle();
    const deal = screen.getByRole('option', { name: /renewal/ });
    fireEvent.mouseMove(deal);
    expect(highlighted()).toBe(deal);
    fireEvent.click(deal);
    await settle();
    expect(router.state.location.pathname).toBe('/deals/7');
  });

  it('closes with Escape, keeping the text, and opens again with the down arrow', async () => {
    open();
    type('ac');
    await settle();
    press('Escape');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(box()).toHaveValue('ac');
    press('ArrowDown');
    expect(screen.getAllByRole('option')).toHaveLength(3);
    fireEvent.blur(box());
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });

  it('says when nothing matches', async () => {
    open(() => ({ body: nothing }));
    type('zzz');
    await settle();
    expect(screen.getAllByText('Nothing matches "zzz".')).toHaveLength(2); // seen, and announced
    press('Enter');
    expect(box()).toHaveValue('zzz');
  });

  it.each([
    ['a refusal', { status: 500, body: {} }],
    ['no connection', 'network'],
  ] as const)('says when the search fails, with %s, and works the next time', async (_, failure) => {
    let answer: { status?: number; body?: unknown } | 'network' = failure;
    open(() => answer);
    type('ac');
    await settle();
    expect(screen.getByRole('alert')).toHaveTextContent("Search didn't work. Try again.");
    answer = { body: found };
    type('acm');
    await settle();
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });
});

import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { companySettingsKey, type CompanySettings } from '../../api/company-settings';
import { setUnreachable } from '../../app/connection';
import { larkfield, notSaved } from '../../test/company-settings';
import { renderPage } from '../../test/pages';
import { mockFetch } from '../../test/render';
import { CompanySettingsPage } from './CompanySettingsPage';

afterEach(() => {
  vi.unstubAllGlobals();
  setUnreachable(false);
});

type Answer = { status?: number; body?: unknown } | 'network';

/** Opens the page. A save answers with the settings it makes, by Dana at noon, unless told otherwise. */
async function openSettings(
  settings: CompanySettings = larkfield,
  onSave: (changes: object) => Answer = (changes) => ({
    body: {
      ...settings,
      ...changes,
      updatedBy: { id: 'dana', name: 'Dana Reyes' },
      updatedAt: '2027-01-03T12:00:00',
    },
  }),
) {
  const { calls } = mockFetch({
    'GET /settings': () => ({ body: settings }),
    'PATCH /settings': (body) => onSave(body as object),
  });
  const page = renderPage(<CompanySettingsPage />, { pattern: '/settings', path: '/settings' });
  await screen.findByLabelText('Company name');
  return { ...page, saves: () => calls.filter((c) => c.method === 'PATCH').map((c) => c.body) };
}
const field = (name: string | RegExp) => screen.getByLabelText(name);
const type = (name: string | RegExp, value: string) => fireEvent.change(field(name), { target: { value } });
const saveButton = () => screen.getByRole('button', { name: 'Save' });
const save = () => fireEvent.click(saveButton());
const question = () => screen.queryByRole('alertdialog', { name: 'Discard your changes?' });
const path = () => screen.getByLabelText('Current path').textContent;

describe('what the page shows', () => {
  it('has the settings, and who changed them last and when (K5)', async () => {
    await openSettings();
    expect(field('Company name')).toHaveValue('Larkfield Systems');
    expect(field(/Address/)).toHaveValue('48 Alder Street\nNew York');
    expect(field(/Tax rate/)).toHaveValue('8.875');
    expect(field(/Tax rate/)).toHaveAccessibleDescription('%');
    expect(field(/Payment terms/)).toHaveAccessibleDescription('days');
    expect(screen.getByText('Last changed by Noah Kim on Jan 2, 2027 at 3:45 PM')).toBeInTheDocument();
  });

  it('is blank before the first save, and says so (K6)', async () => {
    await openSettings(notSaved);
    expect(field('Company name')).toHaveValue('');
    expect(screen.getByText('Nobody has saved the settings yet.')).toBeInTheDocument();
  });
});

describe('saving', () => {
  it('is possible only once something has changed', async () => {
    await openSettings();
    expect(saveButton()).toBeDisabled();
    type(/Phone/, '555');
    await waitFor(() => expect(saveButton()).toBeEnabled());
    type(/Phone/, larkfield.phone!);
    await waitFor(() => expect(saveButton()).toBeDisabled());
  });

  it('sends only the changed settings, and shows who changed them (K5, K7)', async () => {
    const { saves } = await openSettings();
    type(/Tax rate/, '');
    type(/Payment terms/, '0');
    save();
    expect(await screen.findByText('Settings saved')).toBeInTheDocument();
    expect(saves()).toEqual([{ taxRate: null, paymentTermsDays: 0 }]);
    expect(await screen.findByText('Last changed by Dana Reyes on Jan 3, 2027 at 12:00 PM')).toBeInTheDocument();
    expect(field(/Tax rate/)).toHaveValue('');
    expect(field(/Payment terms/)).toHaveValue('0');
    expect(saveButton()).toBeDisabled();
  });

  it('refuses a wrong value without asking the backend, and goes to it (K4)', async () => {
    const { saves } = await openSettings();
    type(/Tax rate/, '150');
    type(/Payment terms/, '400');
    save();
    expect(
      await screen.findByText('Enter a tax rate from 0 to 100, with up to three decimal places'),
    ).toBeInTheDocument();
    expect(screen.getByText('Enter a whole number of days from 0 to 365')).toBeInTheDocument();
    expect(field(/Tax rate/)).toHaveFocus();
    expect(saves()).toEqual([]);
  });

  it('shows what the backend refuses, and goes to the first one on the page', async () => {
    await openSettings(larkfield, () => ({
      status: 422,
      body: { detail: 'Some fields need attention', fields: { quotePrefix: 'Not that one', email: 'Not this one' } },
    }));
    type(/Phone/, '555');
    save();
    expect(await screen.findByText('Not that one')).toBeInTheDocument();
    expect(field(/Email/)).toHaveAccessibleDescription('Not this one');
    await waitFor(() => expect(field(/Email/)).toHaveFocus());
  });

  it("keeps what was typed when the backend can't be reached (G9)", async () => {
    await openSettings(larkfield, () => 'network');
    type(/Phone/, '555');
    save();
    expect(await screen.findByRole('alert')).toHaveTextContent("Your changes weren't saved.");
    expect(field(/Phone/)).toHaveValue('555');
    await waitFor(() => expect(saveButton()).toBeEnabled());
  });
});

describe("someone else's changes (K7)", () => {
  it('show in the other fields, and leave what was typed', async () => {
    const { client, saves } = await openSettings();
    type(/Phone/, '555');
    act(() => {
      client.setQueryData(companySettingsKey, { ...larkfield, phone: '777', taxRate: 5 });
    });
    await waitFor(() => expect(field(/Tax rate/)).toHaveValue('5'));
    expect(field(/Phone/)).toHaveValue('555');
    save();
    await screen.findByText('Settings saved');
    expect(saves()).toEqual([{ phone: '555' }]);
  });
});

describe('leaving (K8)', () => {
  const goToDeals = (page: Awaited<ReturnType<typeof openSettings>>) => act(() => page.router.navigate('/deals'));

  it('asks when there are unsaved changes, and stays or goes', async () => {
    const page = await openSettings();
    type(/Phone/, '555');
    await waitFor(() => expect(saveButton()).toBeEnabled());

    field(/Phone/).focus();
    await goToDeals(page);
    expect(question()).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    await waitFor(() => expect(question()).not.toBeInTheDocument());
    expect(path()).toBe('/settings');
    expect(field(/Phone/)).toHaveValue('555');
    await waitFor(() => expect(field(/Phone/)).toHaveFocus());

    await goToDeals(page);
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(path()).toBe('/deals'));
    expect(question()).not.toBeInTheDocument();
  });

  it("doesn't ask without changes", async () => {
    await goToDeals(await openSettings());
    expect(path()).toBe('/deals');
  });

  it("doesn't ask after a save, or on choosing Settings again", async () => {
    const page = await openSettings();
    type(/Phone/, '555');
    await waitFor(() => expect(saveButton()).toBeEnabled());
    await act(() => page.router.navigate('/settings'));
    expect(question()).not.toBeInTheDocument();
    expect(field(/Phone/)).toHaveValue('555');

    save();
    await screen.findByText('Settings saved');
    await goToDeals(page);
    expect(path()).toBe('/deals');
  });

  it("shows the browser's own warning on a refresh with changes", async () => {
    await openSettings();
    const refresh = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(refresh()).toBe(false);
    type(/Phone/, '555');
    await waitFor(() => expect(refresh()).toBe(true));
  });
});

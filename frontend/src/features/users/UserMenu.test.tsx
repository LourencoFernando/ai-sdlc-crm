import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UnreachableError } from '../../api/client';
import { createQueryClient } from '../../app/query-client';
import { ThemeProvider } from '../../app/ThemeProvider';
import { ToastProvider } from '../../app/toasts';
import { SessionContext, type Session } from '../../auth/session';
import { readySession } from '../../test/session';
import { UserMenu } from './UserMenu';

const saveName = vi.fn<Session['saveName']>();
const signOut = vi.fn<Session['signOut']>();

function openMenu() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ThemeProvider>
        <SessionContext.Provider value={{ ...readySession, saveName, signOut }}>
          <ToastProvider>
            <UserMenu />
          </ToastProvider>
        </SessionContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
  fireEvent.keyDown(screen.getByRole('button', { name: 'Your menu, Dana Reyes' }), { key: 'Enter' });
  return screen.getByRole('menu');
}
const choose = (role: 'menuitem' | 'menuitemradio', name: string) => fireEvent.click(screen.getByRole(role, { name }));

beforeEach(() => {
  saveName.mockReset().mockResolvedValue();
  signOut.mockReset().mockResolvedValue();
});
afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe('the user menu (U11–U13)', () => {
  it('shows the name, the email and each choice', () => {
    const menu = within(openMenu());
    expect(menu.getByText('Dana Reyes')).toBeInTheDocument();
    expect(menu.getByText('dana@accountable.example')).toBeInTheDocument();
    expect(menu.getAllByRole('menuitemradio').map((i) => i.textContent?.trim())).toEqual(['Light', 'Dark', 'System']);
    expect(menu.getAllByRole('menuitem').map((i) => i.textContent?.trim())).toEqual(['Change name', 'Sign out']);
  });

  it('applies a theme at once, marks it, and stays open', () => {
    openMenu();
    expect(screen.getByRole('menuitemradio', { name: 'Light' })).toBeChecked();
    choose('menuitemradio', 'Dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toBeChecked();
    expect(screen.getByRole('menuitemradio', { name: 'Light' })).not.toBeChecked();
  });

  it('signs out', () => {
    openMenu();
    choose('menuitem', 'Sign out');
    expect(signOut).toHaveBeenCalledOnce();
  });
});

describe('changing the name (U6)', () => {
  function openDialog(name: string) {
    openMenu();
    choose('menuitem', 'Change name');
    const dialog = within(screen.getByRole('dialog', { name: 'Change name' }));
    const field = dialog.getByLabelText('Name');
    expect(field).toHaveValue('Dana Reyes');
    fireEvent.change(field, { target: { value: name } });
    fireEvent.click(dialog.getByRole('button', { name: 'Save' }));
    return dialog;
  }

  it('starts from the current name, saves the new one and says so', async () => {
    openDialog(' Dana Kim ');
    expect(await screen.findByText('Name saved')).toBeInTheDocument();
    expect(saveName).toHaveBeenCalledWith('Dana Kim');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('gives the focus back to the button when it closes', async () => {
    openMenu();
    choose('menuitem', 'Change name');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Your menu, Dana Reyes' })).toHaveFocus());
  });

  it('asks for a name', async () => {
    const dialog = openDialog('  ');
    expect(await dialog.findByText('Enter your name')).toBeInTheDocument();
    expect(saveName).not.toHaveBeenCalled();
  });

  it("stays open with what was typed when it can't be saved", async () => {
    saveName.mockRejectedValue(new UnreachableError());
    const dialog = openDialog('Dana Kim');
    expect(await dialog.findByRole('alert')).toHaveTextContent("Your changes weren't saved.");
    expect(dialog.getByLabelText('Name')).toHaveValue('Dana Kim');
  });
});

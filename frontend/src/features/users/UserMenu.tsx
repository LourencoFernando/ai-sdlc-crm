import { useRef, useState } from 'react';
import { DropdownMenu } from 'radix-ui';
import { Link } from 'react-router';
import { Check, LogOut, Monitor, Moon, Pencil, Settings, Sun } from 'lucide-react';
import { useTheme, type ThemeChoice } from '../../app/theme-state';
import { useSession } from '../../auth/session';
import { Avatar } from '../../components/Avatar';
import { ChangeNameDialog } from './ChangeNameDialog';
import './users.css';

const THEMES = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
] as const;

/** The initials button in the top bar and its menu (U11–U13). */
export function UserMenu() {
  const { person, signOut } = useSession();
  const [theme, chooseTheme] = useTheme();
  const [changingName, setChangingName] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  function closeDialog() {
    setChangingName(false);
    // The menu item that opened the dialog is gone, so focus goes back to the button once the dialog is too.
    setTimeout(() => button.current?.focus());
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button ref={button} type="button" className="user-button" aria-label={`Your menu, ${person.name}`}>
            <Avatar name={person.name} large />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content className="menu user-menu" align="end" sideOffset={8}>
            <div className="user-who">
              <p className="user-name truncate">{person.name}</p>
              <p className="muted small truncate">{person.email}</p>
            </div>
            <DropdownMenu.Separator className="menu-line" />
            <DropdownMenu.Label className="menu-label" id="theme-label">
              Theme
            </DropdownMenu.Label>
            <DropdownMenu.RadioGroup
              value={theme}
              onValueChange={(value) => chooseTheme(value as ThemeChoice)}
              aria-labelledby="theme-label"
            >
              {THEMES.map(({ value, label, icon: Icon }) => (
                <DropdownMenu.RadioItem
                  key={value}
                  value={value}
                  className="menu-item"
                  // The menu stays open, so the person sees the change and can try another (U12).
                  onSelect={(e) => e.preventDefault()}
                >
                  <Icon aria-hidden="true" /> {label}
                  <DropdownMenu.ItemIndicator className="menu-check">
                    <Check aria-hidden="true" />
                  </DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
            <DropdownMenu.Separator className="menu-line" />
            <DropdownMenu.Item className="menu-item" asChild>
              <Link to="/settings">
                <Settings aria-hidden="true" /> Settings
              </Link>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={() => setChangingName(true)}>
              <Pencil aria-hidden="true" /> Change name
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={() => void signOut()}>
              <LogOut aria-hidden="true" /> Sign out
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {changingName && <ChangeNameDialog onClose={closeDialog} />}
    </>
  );
}

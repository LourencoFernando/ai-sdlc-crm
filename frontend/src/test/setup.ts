import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { readyAuth } from './session';

vi.mock('../auth/auth-client', () => ({ auth: readyAuth }));

// How long to wait for the screen to catch up. The usual second is too close to a tooltip's own delay
// when another worktree's checks are using the same cores.
configure({ asyncUtilTimeout: 5_000 });

afterEach(() => cleanup());

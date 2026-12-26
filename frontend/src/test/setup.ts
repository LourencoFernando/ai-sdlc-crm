import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { readyAuth } from './session';

vi.mock('../auth/auth-client', () => ({ auth: readyAuth }));

afterEach(() => cleanup());

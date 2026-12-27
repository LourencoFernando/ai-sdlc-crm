import { useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { Tooltip } from 'radix-ui';
import { createQueryClient } from './query-client';
import { ThemeProvider } from './ThemeProvider';
import { ToastProvider } from './toasts';
import { router } from './router';
import { SessionGate } from '../auth/SessionGate';

export function App() {
  const [client] = useState(createQueryClient);
  return (
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <SessionGate>
          <Tooltip.Provider delayDuration={300}>
            <ToastProvider>
              <RouterProvider router={router} />
            </ToastProvider>
          </Tooltip.Provider>
        </SessionGate>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

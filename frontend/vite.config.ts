import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const apiPort = Number(process.env.API_PORT ?? 3100);
const webPort = Number(process.env.WEB_PORT ?? 5173);

/** The only settings that may reach the browser, taken by name so the database password can't. */
const BROWSER_SETTINGS = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'];

/**
 * The run command passes them in. Only a build reads them from .env, because `npm run dev`
 * and the tests never use Supabase.
 */
function browserSettings(command: string, mode: string): Record<string, string> {
  const given = BROWSER_SETTINGS.every((name) => process.env[name]);
  const root = path.resolve(import.meta.dirname, '..');
  const settings = command === 'build' && !given ? loadEnv(mode, root, BROWSER_SETTINGS) : process.env;
  const missing = BROWSER_SETTINGS.filter((name) => !settings[name]);
  if (missing.length > 0) throw new Error(`Missing settings: ${missing.join(', ')}.`);
  return Object.fromEntries(
    BROWSER_SETTINGS.map((name) => [`import.meta.env.${name}`, JSON.stringify(settings[name])]),
  );
}

export default defineConfig(({ command, mode }) => ({
  plugins: [react()],
  define: browserSettings(command, mode),
  server: {
    port: webPort,
    strictPort: true,
    proxy: { '/api': { target: `http://127.0.0.1:${apiPort}`, changeOrigin: true } },
  },
}));

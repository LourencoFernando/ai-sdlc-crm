import * as path from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { static as serveStatic, type NextFunction, type Request, type Response } from 'express';

const API = /^\/api(\/|$)/i;

/** Serves the built frontend. Any other address outside `/api` returns the app, so a link to a record's page works. */
export function serveFrontend(app: INestApplication, dir: string): void {
  const files = serveStatic(dir, { index: false, setHeaders: cacheHashedFiles });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (API.test(req.path) || !['GET', 'HEAD'].includes(req.method)) {
      next();
      return;
    }
    files(req, res, (error?: unknown) => {
      if (error) {
        next(error);
        return;
      }
      // A file from an older release: the page in its place could be kept as if it were that file.
      if (req.path.startsWith('/assets/')) {
        res.sendStatus(404);
        return;
      }
      // Names the current release's files, so browsers must ask for it again each time.
      res.set('Cache-Control', 'no-cache').sendFile(path.join(dir, 'index.html'));
    });
  });
}

/** Vite names the files in `assets/` after their content, so they never change. */
function cacheHashedFiles(res: Response, file: string): void {
  if (path.basename(path.dirname(file)) === 'assets') res.set('Cache-Control', 'public, max-age=31536000, immutable');
}

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import request from 'supertest';
import { createTestApp, TestApp } from './support/test-app';

describe('the built app', () => {
  let t: TestApp;
  let dir: string;
  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'accountable-static-'));
    fs.mkdirSync(path.join(dir, 'assets'));
    fs.writeFileSync(path.join(dir, 'index.html'), '<title>Accountable</title>');
    fs.writeFileSync(path.join(dir, 'assets', 'app-1a2b.js'), 'run()');
    t = await createTestApp({ frontendDir: dir });
  });
  afterAll(async () => {
    await t.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const get = (address: string) => request(t.app.getHttpServer()).get(address);

  it.each(['/', '/contacts', '/deals/12', '/apiary'])('returns the page for %s, without a token', async (address) => {
    const res = await get(address).expect(200);
    expect(res.text).toContain('<title>Accountable</title>');
    expect(res.headers['cache-control']).toBe('no-cache');
  });

  it('returns its files, which browsers can keep', async () => {
    const res = await get('/assets/app-1a2b.js').expect(200);
    expect(res.text).toBe('run()');
    expect(res.headers['cache-control']).toContain('immutable');
  });

  it("doesn't return the page in place of a missing file", async () => {
    await get('/assets/app-old.js').expect(404);
  });

  it.each(['/api', '/api/nope', '/API/nope'])("doesn't return the page for %s", async (address) => {
    const res = await get(address).expect(401);
    expect(res.body).toEqual({ detail: 'Sign in to continue' });
  });

  it("doesn't return files from outside its folder", async () => {
    const res = await get('/..%2f..%2fetc/hosts');
    expect(res.text).not.toContain('localhost');
  });
});

import request from 'supertest';
import { createTestApp, TestApp } from './support/test-app';
import { DANA, NOAH } from './support/sign-in';
import { api } from './support/api';

/** Every route the app registered, with its parameters filled in. */
function registeredRoutes(t: TestApp): { method: 'get' | 'post' | 'put' | 'patch' | 'delete'; path: string }[] {
  const { stack } = t.app.getHttpAdapter().getInstance().router as {
    stack: { route?: { path: string; methods: Record<string, boolean> } }[];
  };
  return stack.flatMap(({ route }) => {
    if (!route || route.path.includes('*')) return [];
    const path = route.path.replace(/:\w+/g, '1');
    return (['get', 'post', 'put', 'patch', 'delete'] as const)
      .filter((method) => route.methods[method])
      .map((method) => ({ method, path }));
  });
}

describe('signing in (U1, U5)', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp({ testSupport: true });
  });
  afterAll(() => t.close());

  const get = (path: string, token?: string) => {
    const req = request(t.app.getHttpServer()).get(path);
    return token === undefined ? req : req.set('Authorization', `Bearer ${token}`);
  };

  it('answers a valid token', async () => {
    await get('/api/meta', await t.signIn.token()).expect(200);
  });

  it('refuses a request with no token, or something else in its place', async () => {
    const res = await get('/api/contacts').expect(401);
    expect(res.body).toEqual({ detail: 'Sign in to continue' });
    await get('/api/contacts', 'not-a-token').expect(401);
    await request(t.app.getHttpServer()).get('/api/contacts').set('Authorization', `Basic ${t.token}`).expect(401);
  });

  it('refuses an expired token', async () => {
    await get('/api/contacts', await t.signIn.token(DANA, { expiresAt: '-1 minute' })).expect(401);
  });

  it('refuses an unsigned token', async () => {
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const claims = Buffer.from(t.token.split('.')[1], 'base64url').toString();
    const unsigned = `${encode({ alg: 'none', typ: 'JWT' })}.${encode(JSON.parse(claims))}.`;
    await get('/api/contacts', unsigned).expect(401);
  });

  it("refuses a token signed with a stranger's key", async () => {
    await get('/api/contacts', await t.signIn.token(DANA, { key: await t.signIn.forgedKey() })).expect(401);
  });

  it.each([
    ['another project', { iss: 'https://other.supabase.co/auth/v1' }],
    ['another audience', { aud: 'anon' }],
    ['nobody', { sub: undefined }],
  ])('refuses a token for %s', async (_, claims) => {
    await get('/api/contacts', await t.signIn.token(DANA, { claims })).expect(401);
  });

  it('lists routes to check', () => {
    expect(registeredRoutes(t).length).toBeGreaterThan(25);
  });

  it('refuses every route without a token, unknown ones included', async () => {
    const routes = [
      ...registeredRoutes(t),
      { method: 'get' as const, path: '/api/nope' },
      { method: 'get' as const, path: '/api' },
    ];
    for (const { method, path } of routes) {
      const res = await request(t.app.getHttpServer())[method](path);
      expect(`${method} ${path} ${res.status}`).toBe(`${method} ${path} 401`);
    }
  });

  it('refuses every route but /api/me before a name is given (U6)', async () => {
    const token = await t.signIn.token(NOAH);
    const open = ['/api/me', '/api/test/reset'];
    const routes = registeredRoutes(t).filter(({ path }) => !open.includes(path));
    for (const { method, path } of [...routes, { method: 'get' as const, path: '/api/nope' }]) {
      const res = await api(t, token).http()[method](path);
      expect(`${method} ${path} ${res.status}`).toBe(`${method} ${path} 403`);
    }
    await get('/api/me', token).expect(200);
  });

  it('gives 404 for an unknown route once signed in', async () => {
    const res = await get('/api/nope', t.token).expect(404);
    expect(res.body).toEqual({ detail: 'Not found' });
  });
});

describe('the public keys', () => {
  let t: TestApp;
  beforeEach(async () => {
    t = await createTestApp();
  });
  afterEach(async () => {
    jest.restoreAllMocks();
    await t.close();
  });
  const status = async (token: string) => (await api(t, token).http().get('/api/meta')).status;

  it('are kept, and fetched again for a key that is not known', async () => {
    expect(await status(t.token)).toBe(200);
    expect(await status(t.token)).toBe(200);
    expect(t.signIn.fetches).toBe(1);

    await t.signIn.changeKey();
    const newToken = await t.signIn.token();
    // The keys are fetched at most twice a minute, however many unknown ones turn up.
    const later = Date.now() + 40_000;
    jest.spyOn(Date, 'now').mockReturnValue(later);
    expect(await status(newToken)).toBe(200);
    expect(t.signIn.fetches).toBe(2);
  });

  it("give 503, not 401, when they can't be fetched, so nobody is signed out", async () => {
    t.signIn.down = true;
    expect(await status(t.token)).toBe(503);
  });
});

// A local stand-in for Supabase Auth, for development and the tests: it signs in the made-up people,
// renews and ends their sessions, and publishes its public key, answering the same calls as the real one.
// It listens on this computer only and isn't part of the build.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { exportJWK, generateKeyPair, importJWK, jwtVerify, SignJWT } from 'jose';
import people from './made-up-people.json' with { type: 'json' };

const port = Number(process.env.AUTH_PORT ?? 3190);
const issuer = `http://127.0.0.1:${port}/auth/v1`;
const HOUR = 3600;

// The key is made the first time and kept in data/, which git ignores, along with the sessions
// that were signed out, so a restart neither signs anyone out nor lets anyone back in.
const file = resolve(process.env.AUTH_FILE ?? resolve(import.meta.dirname, '../data/auth-stand-in.json'));
const state = await loadState();
const privateKey = await importJWK(state.key, 'ES256');
const publicJwk = { ...state.key };
delete publicJwk.d; // the private part
const publicKey = await importJWK(publicJwk, 'ES256');

async function loadState() {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const { privateKey: made } = await generateKeyPair('ES256', { extractable: true });
  const fresh = { key: { ...(await exportJWK(made)), kid: randomUUID(), alg: 'ES256', use: 'sig' }, signedOut: [] };
  mkdirSync(dirname(file), { recursive: true });
  save(fresh);
  return fresh;
}

function save(value) {
  writeFileSync(file, JSON.stringify(value), { mode: 0o600 });
}

function sign(claims, audience, lifetime) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'ES256', kid: state.key.kid, typ: 'JWT' })
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setJti(randomUUID())
    .setExpirationTime(`${lifetime}s`)
    .sign(privateKey);
}

/** A session in the shape Supabase Auth returns. */
async function sessionFor(person, sessionId = randomUUID()) {
  const user = { id: person.id, aud: 'authenticated', role: 'authenticated', email: person.email };
  const claims = { sub: person.id, email: person.email, role: 'authenticated', session_id: sessionId };
  return {
    access_token: await sign(claims, 'authenticated', HOUR),
    token_type: 'bearer',
    expires_in: HOUR,
    expires_at: Math.floor(Date.now() / 1000) + HOUR,
    refresh_token: await sign({ sub: person.id, session_id: sessionId }, 'refresh', 30 * 24 * HOUR),
    user,
  };
}

const refusal = (status, code, msg) => ({ status, body: { code, msg } });

async function signIn({ email, password }) {
  const person = people.find((p) => p.email === String(email).trim().toLowerCase() && p.password === password);
  if (!person) return refusal(400, 'invalid_credentials', 'Invalid login credentials');
  return { status: 200, body: await sessionFor(person) };
}

async function renew({ refresh_token: token }) {
  try {
    const { payload } = await jwtVerify(String(token), publicKey, { issuer, audience: 'refresh' });
    const person = people.find((p) => p.id === payload.sub);
    if (person && !state.signedOut.includes(payload.session_id)) {
      return { status: 200, body: await sessionFor(person, payload.session_id) };
    }
  } catch {
    // Expired, or not one of ours: refused below.
  }
  return refusal(400, 'refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
}

async function signOut(authorization = '') {
  try {
    const { payload } = await jwtVerify(authorization.replace(/^Bearer /i, ''), publicKey, { issuer });
    state.signedOut.push(payload.session_id);
    save(state);
    return { status: 204 };
  } catch {
    return refusal(401, 'bad_jwt', 'Invalid token');
  }
}

async function answer(req) {
  const { pathname, searchParams } = new URL(req.url, issuer);
  const route = `${req.method} ${pathname.replace('/auth/v1', '')}`;
  if (route === 'GET /.well-known/jwks.json') return { status: 200, body: { keys: [publicJwk] } };
  if (route === 'POST /logout') return signOut(req.headers.authorization);
  if (route === 'POST /token') {
    const body = await readJson(req);
    return searchParams.get('grant_type') === 'refresh_token' ? renew(body) : signIn(body);
  }
  return refusal(404, 'not_found', 'The local sign-in has no such address');
}

async function readJson(req) {
  let text = '';
  for await (const chunk of req) text += chunk;
  return JSON.parse(text || '{}');
}

const server = createServer(async (req, res) => {
  // The browser calls it from the app's address, as it calls Supabase.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] ?? '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST');
  if (req.method === 'OPTIONS') {
    res.writeHead(204).end();
    return;
  }
  const { status, body } = await answer(req).catch(() => refusal(400, 'bad_json', 'Could not read the request'));
  res.writeHead(status, { 'Content-Type': 'application/json' }).end(body && JSON.stringify(body));
});

server.listen(port, '127.0.0.1', () => console.log(`Local sign-in listening on http://127.0.0.1:${port}`));

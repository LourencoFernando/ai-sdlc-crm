import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { exportJWK, generateKeyPair, SignJWT, type JWTPayload } from 'jose';

export const DANA = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Dana Reyes',
  email: 'dana@accountable.example',
};
export const NOAH = { id: '22222222-2222-4222-8222-222222222222', name: 'Noah Kim', email: 'noah@accountable.example' };

type KeyPair = Awaited<ReturnType<typeof generateKeyPair>> & { kid: string };

let made = 0;
async function makeKey(): Promise<KeyPair> {
  return { ...(await generateKeyPair('ES256')), kid: `key-${++made}` };
}

/** Publishes the public keys as Supabase Auth does, and signs tokens with keys made for the run. */
export class TestSignIn {
  /** How many times the backend fetched the public keys. */
  fetches = 0;
  /** Makes the keys' address answer with an error, as if Supabase were down. */
  down = false;

  private constructor(
    private readonly server: Server,
    private key: KeyPair,
  ) {}

  static async start(): Promise<TestSignIn> {
    const server = createServer((_, res) => void signIn.publish(res));
    const signIn = new TestSignIn(server, await makeKey());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    return signIn;
  }

  get url(): string {
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  /** Signs with a new key from now on, and publishes only that one. */
  async changeKey(): Promise<void> {
    this.key = await makeKey();
  }

  /** A token as Supabase Auth makes them, unless `claims`, `expiresAt` or `key` say otherwise. */
  async token(
    person: { id: string; email: string } = DANA,
    options: { claims?: JWTPayload; expiresAt?: string; key?: KeyPair } = {},
  ): Promise<string> {
    const key = options.key ?? this.key;
    return new SignJWT({
      iss: `${this.url}/auth/v1`,
      aud: 'authenticated',
      sub: person.id,
      email: person.email,
      role: 'authenticated',
      ...options.claims,
    })
      .setProtectedHeader({ alg: 'ES256', kid: key.kid, typ: 'JWT' })
      .setIssuedAt()
      .setExpirationTime(options.expiresAt ?? '1h')
      .sign(key.privateKey);
  }

  /** A stranger's key that claims to be the published one. */
  async forgedKey(): Promise<KeyPair> {
    return { ...(await makeKey()), kid: this.key.kid };
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise((resolve) => this.server.close(resolve));
  }

  private async publish(res: ServerResponse): Promise<void> {
    this.fetches++;
    if (this.down) {
      res.writeHead(500).end();
      return;
    }
    const jwk = { ...(await exportJWK(this.key.publicKey)), kid: this.key.kid, alg: 'ES256', use: 'sig' };
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ keys: [jwk] }));
  }
}

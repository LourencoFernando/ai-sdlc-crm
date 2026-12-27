// Prisma's migration tool checks certificates with the operating system's rules, and macOS refuses
// Supabase's because it's valid for more than 825 days. So the tool connects to this relay, on this
// computer only, and the relay makes the encrypted connection and checks the certificate with Node.
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { resolve } from 'node:path';
import { connect as connectTls } from 'node:tls';

const supabaseCa = resolve(import.meta.dirname, '../backend/prisma/postgres/supabase-ca.crt');
// The Postgres message that asks for encryption: its length, then a fixed code.
const askForTls = Buffer.from([0, 0, 0, 8, 4, 210, 22, 47]);

/** Returns the address to use in place of `databaseUrl`, and a function that stops the relay. */
export async function openRelay(databaseUrl, ca = readFileSync(supabaseCa, 'utf8')) {
  if (!URL.canParse(databaseUrl)) throw new Error('DATABASE_URL is not a valid address.');
  const address = new URL(databaseUrl);
  const host = address.hostname;
  const port = Number(address.port) || 5432;
  const sockets = new Set();

  const server = createServer(async (client) => {
    const plain = connect(port, host);
    const stop = (error) => {
      if (error) console.error(`No secure connection to ${host}: ${error.message}`);
      client.destroy();
      plain.destroy();
    };
    sockets.add(client).add(plain);
    client.on('error', () => stop()).on('close', () => stop());
    plain.on('close', () => stop());
    try {
      await once(plain, 'connect');
      plain.write(askForTls);
      const [answer] = await once(plain, 'data');
      if (answer.toString() !== 'S') throw new Error('the server does not offer encryption');
      const secure = connectTls({ socket: plain, servername: host, ca, rejectUnauthorized: true });
      await once(secure, 'secureConnect');
      secure.on('error', stop);
      client.pipe(secure).pipe(client);
    } catch (error) {
      stop(error);
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  for (const name of [...address.searchParams.keys()]) if (/^ssl/i.test(name)) address.searchParams.delete(name);
  address.hostname = '127.0.0.1';
  address.port = String(server.address().port);
  address.searchParams.set('sslmode', 'disable');
  const close = () => {
    server.close();
    for (const socket of sockets) socket.destroy();
  };
  return { url: address.toString(), close };
}

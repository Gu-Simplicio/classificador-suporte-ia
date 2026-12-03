import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createApp } from './app.js';
import { createDatabase } from './db.js';

const backendDirectory = fileURLToPath(new URL('..', import.meta.url));
dotenv.config({ path: resolve(backendDirectory, '.env') });

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT deve ser um número inteiro entre 1 e 65535.');
}

const db = createDatabase(resolve(backendDirectory, 'database.sqlite'));
const app = createApp(db);
const server = app.listen(port, () => {
  console.log(`API disponível na porta ${port}.`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

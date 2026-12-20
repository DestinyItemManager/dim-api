/* eslint-disable */
import DBMigrate from 'db-migrate';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import pg from 'pg';

const DATABASE_CONFIG = './api/database.json';

export default async function setupDatabase() {
  try {
    execSync('docker stop dim-api-postgres', {
      stdio: 'inherit',
      sterr: 'inherit',
    });
  } catch {}

  try {
    execSync('docker rm dim-api-postgres', {
      stdio: 'inherit',
      sterr: 'inherit',
    });
  } catch {}

  try {
    execSync(
      'docker run --name dim-api-postgres -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=travis_ci_test -p 5432:5432 -d postgres',
      {
        stdio: 'inherit',
        sterr: 'inherit',
      },
    );
  } catch (error) {
    console.error('Failed to start Docker container:', error.message);
    throw error;
  }

  await waitForPostgres();

  const dbmigrate = DBMigrate.getInstance(true, {
    config: DATABASE_CONFIG,
    cmdOptions: {
      'migrations-dir': './api/migrations',
    },
    env: 'test',
  });

  await dbmigrate.up();

  return true;
}

/**
 * Wait until Postgres accepts TCP connections and answers a query. A fixed
 * sleep isn't enough: on a fresh CI runner the container is still running
 * initdb (whose temporary server only listens on a unix socket), so Docker's
 * port proxy accepts and then resets the connection (ECONNRESET).
 */
async function waitForPostgres(timeoutMs = 60_000) {
  // Use the same connection details the migrations will use
  const { host, port, user, password, database } = JSON.parse(
    readFileSync(DATABASE_CONFIG, 'utf8'),
  ).test;
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    const client = new pg.Client({
      host,
      port,
      user,
      password,
      database,
      connectionTimeoutMillis: 2000,
    });
    // Swallow async socket errors so they don't crash the process
    client.on('error', () => {});
    try {
      await client.connect();
      await client.query('SELECT 1');
      await client.end();
      return;
    } catch (error) {
      lastError = error;
      await client.end().catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error(`Postgres did not become ready within ${timeoutMs}ms: ${lastError?.message}`);
}

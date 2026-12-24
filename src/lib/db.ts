import 'server-only';
import path from 'node:path';
import { sha256 } from './crypto.ts';
import { SCHEMA } from './schema.ts';
import { seed } from './seed.ts';

/**
 * One tiny query interface over two engines:
 *  - Postgres, when DATABASE_URL (or POSTGRES_URL) is set. This is production.
 *  - PGlite, a real Postgres compiled to WASM, for local work with zero setup.
 * On Vercel without a database the site still runs, read-only, from ./content.
 */
export interface Db {
  q<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
export const dbMode: 'postgres' | 'local' | 'readonly' = url ? 'postgres' : process.env.VERCEL ? 'readonly' : 'local';

/** Names this database without giving its address away, so the cache can tell two databases apart. */
export const dbKey = sha256(`${dbMode} ${url || (process.env.LOCAL_DB_DIR ?? '')}`).slice(0, 16);

const globalForDb = globalThis as unknown as { __db?: Promise<Db> };

async function connect(): Promise<Db> {
  if (dbMode === 'readonly') throw new Error('No database is connected.');
  let db: Db;
  if (dbMode === 'postgres') {
    const { Pool } = await import('pg');
    const { attachDatabasePool } = await import('@vercel/functions');
    const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 5_000, connectionTimeoutMillis: 10_000 });
    attachDatabasePool(pool);
    db = { q: async (sql, params = []) => (await pool.query(sql, params)).rows };
    // Two instances may start at once; the lock makes the second one wait for the first.
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query('select pg_advisory_xact_lock(724112)');
      for (const statement of SCHEMA) await client.query(statement);
      await seed({ q: async (sql, params = []) => (await client.query(sql, params)).rows });
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
    return db;
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const { mkdir } = await import('node:fs/promises');
  // Only for local work, so the bundler must not follow this path and ship the whole project.
  const dir = path.join(/*turbopackIgnore: true*/ process.cwd(), process.env.LOCAL_DB_DIR || '.data/pg');
  await mkdir(path.dirname(dir), { recursive: true });
  const lite = await PGlite.create(dir);
  db = { q: async <T,>(sql: string, params: unknown[] = []) => (await lite.query<T>(sql, params)).rows };
  for (const statement of SCHEMA) await lite.exec(statement);
  await seed(db);
  return db;
}

export function getDb(): Promise<Db> {
  globalForDb.__db ??= connect().catch((error) => {
    globalForDb.__db = undefined; // let the next request try again
    throw error;
  });
  return globalForDb.__db;
}

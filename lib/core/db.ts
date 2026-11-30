import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { env } from "./env";

declare global {
  var __pgPool: Pool | undefined;
}

function pool(): Pool {
  if (!globalThis.__pgPool) {
    globalThis.__pgPool = new Pool({ connectionString: env().DATABASE_URL, max: 10, idleTimeoutMillis: 30_000 });
  }
  return globalThis.__pgPool;
}

type Executor = Pick<PoolClient, "query">;

/** Run a parameterised query and return all rows. */
export async function sql<T extends QueryResultRow>(text: string, params: unknown[] = [], db: Executor = pool()): Promise<T[]> {
  const result = await db.query<T>(text, params);
  return result.rows;
}

/** Run a parameterised query and return the first row, or null. */
export async function sqlOne<T extends QueryResultRow>(text: string, params: unknown[] = [], db: Executor = pool()): Promise<T | null> {
  const rows = await sql<T>(text, params, db);
  return rows[0] ?? null;
}

/** Run `fn` inside a transaction; rolls back on any thrown error. */
export async function transaction<T>(fn: (db: Executor) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505";
}

export type { Executor };

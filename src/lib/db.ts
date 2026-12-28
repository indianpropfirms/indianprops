import "server-only";
import { Pool, type QueryResultRow } from "pg";
import { createDatabaseConnector } from "@aws-amplifygen3/db-js";

declare global {
  var __indianpropsPgPool: Pool | undefined;
  var __indianpropsPgPoolCreatedAt: number | undefined;
}

const TOKEN_REFRESH_MS = 45 * 60 * 1000; // Refresh Amplify DB IAM token before 1h expiry

export async function getDbPool(): Promise<Pool> {
  const now = Date.now();
  if (
    globalThis.__indianpropsPgPool &&
    globalThis.__indianpropsPgPoolCreatedAt &&
    now - globalThis.__indianpropsPgPoolCreatedAt < TOKEN_REFRESH_MS
  ) {
    return globalThis.__indianpropsPgPool;
  }

  if (globalThis.__indianpropsPgPool) {
    await globalThis.__indianpropsPgPool.end().catch(() => {});
  }

  const connector = createDatabaseConnector();
  const config = await connector.pgConfig();
  const pool = new Pool({
    ...config,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  globalThis.__indianpropsPgPool = pool;
  globalThis.__indianpropsPgPoolCreatedAt = now;
  return pool;
}

export async function queryDb<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const pool = await getDbPool();
  const result = await pool.query<T>(sql, params);
  return result.rows;
}

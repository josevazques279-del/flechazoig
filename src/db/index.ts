import { drizzle, NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

declare global {
  var __flechazoPool: Pool | undefined;
  var __flechazoDb: NodePgDatabase<typeof schema> | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL no está configurada");
  }
  return new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl:
      process.env.DATABASE_SSL === "true"
        ? { rejectUnauthorized: false }
        : undefined,
  });
}

export function getPool(): Pool {
  if (!globalThis.__flechazoPool) {
    globalThis.__flechazoPool = createPool();
  }
  return globalThis.__flechazoPool;
}

export function getDb(): NodePgDatabase<typeof schema> {
  if (!globalThis.__flechazoDb) {
    globalThis.__flechazoDb = drizzle(getPool(), { schema });
  }
  return globalThis.__flechazoDb;
}

export async function checkDbConnection(): Promise<boolean> {
  try {
    const pool = getPool();
    await pool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

export { schema };

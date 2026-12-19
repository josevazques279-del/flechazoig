import path from "path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

async function runMigrations() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("[migrate] DATABASE_URL no está configurada.");
    process.exit(1);
  }

  const pool = new Pool({
    connectionString,
    max: 2,
    connectionTimeoutMillis: 15_000,
    ssl:
      process.env.DATABASE_SSL === "true"
        ? { rejectUnauthorized: false }
        : undefined,
  });

  try {
    const db = drizzle(pool);
    const migrationsFolder = path.resolve(process.cwd(), "drizzle");
    console.log(`[migrate] Ejecutando migraciones desde ${migrationsFolder}...`);
    await migrate(db, { migrationsFolder });
    console.log("[migrate] Migraciones completadas con éxito.");
  } catch (err) {
    console.error("[migrate] Error al ejecutar migraciones:", err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigrations();

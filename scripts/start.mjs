import path from "path";
import { spawn } from "child_process";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const { Pool } = pg;

async function runStartupMigrations() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.warn("[startup] DATABASE_URL not set; skipping migrations.");
    return;
  }

  const maxAttempts = 10;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const pool = new Pool({
      connectionString,
      max: 2,
      connectionTimeoutMillis: 10_000,
      ssl:
        process.env.DATABASE_SSL === "true"
          ? { rejectUnauthorized: false }
          : undefined,
    });
    try {
      const db = drizzle(pool);
      const migrationsFolder = path.resolve(process.cwd(), "drizzle");
      console.log(
        `[startup] Running PostgreSQL migrations (attempt ${attempt}/${maxAttempts})...`
      );
      await migrate(db, { migrationsFolder });
      console.log("[startup] Migrations applied successfully.");
      await pool.end();
      return;
    } catch (err) {
      await pool.end().catch(() => {});
      console.error(
        `[startup] Migration attempt ${attempt} failed:`,
        err instanceof Error ? err.message : err
      );
      if (attempt === maxAttempts) {
        process.exit(1);
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

async function main() {
  await runStartupMigrations();
  const child = spawn(process.execPath, ["server.js"], {
    stdio: "inherit",
    env: process.env,
  });
  child.on("exit", (code) => process.exit(code ?? 0));
  process.on("SIGTERM", () => child.kill("SIGTERM"));
  process.on("SIGINT", () => child.kill("SIGINT"));
}

main();

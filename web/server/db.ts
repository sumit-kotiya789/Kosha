import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";

export type Database = PgDatabase<PgQueryResultHKT>;

const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 5_000 });
attachDatabasePool(pool);
pool.on("error", (error) => console.error("Idle database connection closed:", error.message));

export const db: Database = drizzle(pool);

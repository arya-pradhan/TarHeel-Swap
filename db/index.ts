import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Reuse one client across dev hot reloads; otherwise each reload opens a new pool and leaks connections.
const globalForDb = globalThis as unknown as { pgClient?: postgres.Sql };

// Supabase's transaction pooler (port 6543) doesn't support prepared statements.
const client = globalForDb.pgClient ?? postgres(process.env.DATABASE_URL!, { prepare: false });
if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle(client, { schema });

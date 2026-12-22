import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getDatabaseEnv } from "@/lib/env";
import { schema } from "./schema";

export type CmsDatabase = NodePgDatabase<typeof schema>;

let poolInstance: Pool | undefined;
let dbInstance: CmsDatabase | undefined;

function getPool(): Pool {
  if (!poolInstance) {
    const { DATABASE_URL } = getDatabaseEnv();
    poolInstance = new Pool({
      connectionString: DATABASE_URL,
      max: 10,
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 30_000,
    });
  }
  return poolInstance;
}

export function getDb(): CmsDatabase {
  if (!dbInstance) {
    dbInstance = drizzle(getPool(), { schema });
  }
  return dbInstance;
}

export async function closeDb(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = undefined;
    dbInstance = undefined;
  }
}

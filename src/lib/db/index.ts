import { drizzle } from "drizzle-orm/libsql";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as schema from "./schema";

/**
 * The Turso client is created lazily, on first actual use — NOT at module
 * import time. This matters because Next.js imports every API route module
 * during "collect page data" at BUILD time (to read its config exports),
 * even though the route itself is force-dynamic and only really runs per
 * request. If createClient() ran at the top level, the build would crash
 * whenever TURSO_DATABASE_URL isn't set in the build environment — e.g. a
 * fresh Vercel project before env vars are added — even though the app
 * would have worked fine at runtime once deployed with them set.
 */
let _db: LibSQLDatabase<typeof schema> | null = null;

function getDb(): LibSQLDatabase<typeof schema> {
  if (!_db) {
    const client = createClient({
      url: process.env.TURSO_DATABASE_URL!,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
    _db = drizzle(client, { schema });
  }
  return _db;
}

export const db = new Proxy({} as LibSQLDatabase<typeof schema>, {
  get(_target, prop, receiver) {
    return Reflect.get(getDb(), prop, receiver);
  },
});

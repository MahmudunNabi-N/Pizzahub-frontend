import { MongoClient, type Db } from "mongodb";

// NOTE: this module must be safe to import at build time (Next.js collects
// page data by evaluating route modules, including on Vercel where env vars
// may not be present during "Collecting page data"). So nothing here throws
// or connects at import time: the client is created lazily on first real
// database use, and a missing MONGODB_URI in production fails then, at
// request time, with a clear actionable error instead of crashing the build.

const globalForMongo = globalThis as typeof globalThis & { mongoClient?: MongoClient; mongoKey?: string };

function resolveMongoConfig(): { uri: string; dbName: string } {
  const uri =
    process.env.MONGODB_URI ||
    (process.env.NODE_ENV === "production" ? "" : "mongodb://127.0.0.1:27017/pizzahub");
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Set MONGODB_URI in the environment — on Vercel: Project Settings → Environment Variables (Production scope), then redeploy."
    );
  }
  return { uri, dbName: process.env.MONGODB_DB_NAME || "pizzahub" };
}

export function getMongoDb(): Db {
  const { uri, dbName } = resolveMongoConfig();
  const key = `${uri}::${dbName}`;
  // Recreate the cached client if the URI/db changed (e.g. .env.local edited
  // while the dev server is running) instead of reusing a stale connection.
  if (!globalForMongo.mongoClient || globalForMongo.mongoKey !== key) {
    const stale = globalForMongo.mongoClient;
    globalForMongo.mongoClient = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 10000 });
    globalForMongo.mongoKey = key;
    if (stale) void stale.close().catch(() => undefined);
  }
  return globalForMongo.mongoClient.db(dbName);
}

/**
 * Lazy stand-in for a Mongo `Db` suitable for `mongodbAdapter(...)` at
 * module scope: every property access resolves the real Db (creating the
 * client on first use). Constructing MongoClient does not open a socket,
 * and during builds the adapter only logs index-setup failures instead of
 * throwing, so importing this module never breaks `next build`.
 */
export const mongoDb: Db = new Proxy({} as Db, {
  get(_target, prop) {
    if (prop === "then") return undefined; // never thenable
    const db = getMongoDb();
    const value = (db as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(db) : value;
  },
});

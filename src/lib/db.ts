import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI || (process.env.NODE_ENV === "production" ? "" : "mongodb://127.0.0.1:27017/pizzahub");
if (!uri) throw new Error("MONGODB_URI is required in production.");

const globalForMongo = globalThis as typeof globalThis & { mongoClient?: MongoClient; mongoUri?: string };
// Recreate the cached client if MONGODB_URI changed (e.g. .env.local edited
// while the dev server is running) instead of reusing a stale connection.
if (!globalForMongo.mongoClient || globalForMongo.mongoUri !== uri) {
  const stale = globalForMongo.mongoClient;
  globalForMongo.mongoClient = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 10000 });
  globalForMongo.mongoUri = uri;
  if (stale) void stale.close().catch(() => undefined);
}
export const mongoClient = globalForMongo.mongoClient;
export const mongoDb = mongoClient.db(process.env.MONGODB_DB_NAME || "pizzahub");

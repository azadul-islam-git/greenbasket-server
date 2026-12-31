import { MongoClient } from "mongodb";

let client;
let database;
let connectionPromise;

export async function connectDB() {
  if (database) {
    return database;
  }

  if (!connectionPromise) {
    connectionPromise = (async () => {
      const uri = process.env.MONGODB_URI;
      const dbName = process.env.DB_NAME;

      if (!uri || !dbName) {
        throw new Error("MongoDB environment variables are missing.");
      }

      const newClient = new MongoClient(uri);

      await newClient.connect();

      client = newClient;
      database = client.db(dbName);

      console.log(`MongoDB connected: ${dbName}`);

      return database;
    })().catch((error) => {
      connectionPromise = undefined;

      console.error("MongoDB connection failed:", error);

      throw error;
    });
  }

  return connectionPromise;
}

export function getDB() {
  if (!database) {
    throw new Error("Database is not connected yet.");
  }

  return database;
}

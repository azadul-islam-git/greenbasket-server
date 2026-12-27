import { MongoClient } from "mongodb";

let client;
let database;

export async function connectDB() {
  try {
    const uri = process.env.MONGODB_URI;
    const dbName = process.env.DB_NAME;

    if (!uri || !dbName) {
      throw new Error("MongoDB environment variables are missing.");
    }

    client = new MongoClient(uri);

    await client.connect();

    database = client.db(dbName);

    console.log(`MongoDB connected: ${dbName}`);

    return database;
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }
}

export function getDB() {
  if (!database) {
    throw new Error("Database is not connected yet.");
  }

  return database;
}

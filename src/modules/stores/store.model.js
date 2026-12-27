import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "stores";

export function getStoreCollection() {
  return getDB().collection(COLLECTION_NAME);
}

export async function createStoreIndexes() {
  const stores = getStoreCollection();

  // Ensure each manager can be assigned to only one store.
  await stores.createIndex({ managerId: 1 }, { unique: true });

  // Support filtering stores by status.
  await stores.createIndex({ status: 1 });

  // Support sorting stores by creation date.
  await stores.createIndex({ createdAt: -1 });

  console.log("Store indexes created successfully.");
}

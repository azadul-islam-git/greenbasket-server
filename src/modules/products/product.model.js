import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "products";

export function getProductCollection() {
  return getDB().collection(COLLECTION_NAME);
}

export async function createProductIndexes() {
  const products = getProductCollection();

  await products.createIndex({ name: 1 });
  await products.createIndex({ category: 1 });
  await products.createIndex({ storeId: 1 });
  await products.createIndex({ createdAt: -1 });

  console.log("Product indexes created successfully.");
}

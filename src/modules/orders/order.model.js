import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "orders";

export function getOrderCollection() {
  return getDB().collection(COLLECTION_NAME);
}

export async function createOrderIndexes() {
  const orders = getOrderCollection();

  await orders.createIndex({ customerId: 1, createdAt: -1 });
  await orders.createIndex({ storeId: 1, createdAt: -1 });
  await orders.createIndex({ storeId: 1, orderStatus: 1 });
  await orders.createIndex({ orderStatus: 1 });
  await orders.createIndex({ paymentStatus: 1 });
  await orders.createIndex({ createdAt: -1 });

  console.log("Order indexes created successfully.");
}

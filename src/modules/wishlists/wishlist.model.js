import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "wishlists";

export function getWishlistCollection() {
  return getDB().collection(COLLECTION_NAME);
}

export async function createWishlistIndexes() {
  const wishlists = getWishlistCollection();

  // One wishlist entry per customer/product pair.
  await wishlists.createIndex(
    { userId: 1, productId: 1 },
    { unique: true },
  );

  // Support listing a customer's wishlist newest first.
  await wishlists.createIndex({ userId: 1, createdAt: -1 });

  console.log("Wishlist indexes created successfully.");
}

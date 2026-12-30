import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "reviews";

export function getReviewCollection() {
  return getDB().collection(COLLECTION_NAME);
}

export async function createReviewIndexes() {
  const reviews = getReviewCollection();

  // One review per customer and product.
  await reviews.createIndex(
    { userId: 1, productId: 1 },
    { unique: true },
  );

  // Support listing and summarizing reviews per product.
  await reviews.createIndex({ productId: 1, createdAt: -1 });

  // Support the public "all reviews" listing.
  await reviews.createIndex({ createdAt: -1 });

  console.log("Review indexes created successfully.");
}

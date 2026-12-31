import { connectDB } from "./db.js";

import { createProductIndexes } from "../modules/products/product.model.js";
import { createStoreIndexes } from "../modules/stores/store.model.js";
import { createOrderIndexes } from "../modules/orders/order.model.js";
import { createWishlistIndexes } from "../modules/wishlists/wishlist.model.js";
import { createReviewIndexes } from "../modules/reviews/review.model.js";

let initializationPromise;

export function initializeDatabase() {
  if (!initializationPromise) {
    initializationPromise = (async () => {
      await connectDB();

      await createProductIndexes();
      await createStoreIndexes();
      await createOrderIndexes();
      await createWishlistIndexes();
      await createReviewIndexes();

      console.log("GreenBasket database initialization completed.");
    })().catch((error) => {
      initializationPromise = undefined;
      throw error;
    });
  }

  return initializationPromise;
}

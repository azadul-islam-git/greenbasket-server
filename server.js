import "dotenv/config";

import app from "./src/app.js";
import { connectDB } from "./src/config/db.js";
import { createProductIndexes } from "./src/modules/products/product.model.js";
import { createStoreIndexes } from "./src/modules/stores/store.model.js";
import { createOrderIndexes } from "./src/modules/orders/order.model.js";
import { createWishlistIndexes } from "./src/modules/wishlists/wishlist.model.js";
import { createReviewIndexes } from "./src/modules/reviews/review.model.js";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    await createProductIndexes();
    await createStoreIndexes();
    await createOrderIndexes();
    await createWishlistIndexes();
    await createReviewIndexes();

    app.listen(PORT, () => {
      console.log(`GreenBasket server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start GreenBasket server:", error);
    process.exit(1);
  }
}

startServer();

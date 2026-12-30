import { ObjectId } from "mongodb";

import { getWishlistCollection } from "./wishlist.model.js";
import { getPublicProductById } from "../products/product.service.js";

function createWishlistError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export async function getWishlistByUserId(userId) {
  const wishlists = getWishlistCollection();

  return wishlists
    .aggregate([
      {
        $match: { userId },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $lookup: {
          from: "products",
          localField: "productId",
          foreignField: "_id",
          as: "product",
        },
      },
      {
        $unwind: "$product",
      },
      {
        $lookup: {
          from: "stores",
          localField: "product.storeId",
          foreignField: "_id",
          as: "store",
        },
      },
      {
        $unwind: "$store",
      },
      {
        $match: {
          "store.status": "active",
        },
      },
      {
        $lookup: {
          from: "reviews",
          let: { productId: "$product._id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$productId", "$$productId"] },
              },
            },
            {
              $group: {
                _id: null,
                averageRating: { $avg: "$rating" },
                reviewCount: { $sum: 1 },
              },
            },
          ],
          as: "reviewStats",
        },
      },
      {
        $project: {
          _id: "$product._id",
          name: "$product.name",
          description: "$product.description",
          category: "$product.category",
          image: "$product.image",
          price: "$product.price",
          discountedPrice: "$product.discountedPrice",
          unit: "$product.unit",
          stock: "$product.stock",
          storeId: "$product.storeId",
          storeName: "$store.name",
          createdAt: "$product.createdAt",
          addedAt: "$createdAt",
          averageRating: {
            $round: [
              {
                $ifNull: [
                  { $arrayElemAt: ["$reviewStats.averageRating", 0] },
                  0,
                ],
              },
              1,
            ],
          },
          reviewCount: {
            $ifNull: [{ $arrayElemAt: ["$reviewStats.reviewCount", 0] }, 0],
          },
        },
      },
    ])
    .toArray();
}

export async function addToWishlist(userId, productId) {
  if (!ObjectId.isValid(productId)) {
    throw createWishlistError("Invalid product ID.");
  }

  const product = await getPublicProductById(productId);

  if (!product) {
    throw createWishlistError("Product not found.", 404);
  }

  const wishlists = getWishlistCollection();
  const productObjectId = new ObjectId(productId);

  try {
    await wishlists.updateOne(
      {
        userId,
        productId: productObjectId,
      },
      {
        $setOnInsert: {
          userId,
          productId: productObjectId,
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );
  } catch (error) {
    // Another request may have inserted the same item concurrently.
    if (error?.code !== 11000) {
      throw error;
    }
  }

  return {
    added: true,
    productId,
  };
}

export async function removeFromWishlist(userId, productId) {
  if (!ObjectId.isValid(productId)) {
    throw createWishlistError("Invalid product ID.");
  }

  const wishlists = getWishlistCollection();

  const result = await wishlists.deleteOne({
    userId,
    productId: new ObjectId(productId),
  });

  return {
    removed: result.deletedCount > 0,
    productId,
  };
}

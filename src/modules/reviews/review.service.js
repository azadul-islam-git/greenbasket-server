import { ObjectId } from "mongodb";

import { getReviewCollection } from "./review.model.js";
import { getOrderCollection } from "../orders/order.model.js";
import { getPublicProductById } from "../products/product.service.js";

function createReviewError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function validateReviewData(data) {
  const errors = [];

  const rating = Number(data?.rating);

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.push("Rating must be an integer between 1 and 5.");
  }

  const comment =
    typeof data?.comment === "string" ? data.comment.trim() : "";

  if (comment.length < 2) {
    errors.push("Review comment must be at least 2 characters long.");
  }

  if (comment.length > 500) {
    errors.push("Review comment cannot exceed 500 characters.");
  }

  return {
    errors,
    rating,
    comment,
  };
}

const userLookupStage = {
  $lookup: {
    from: "user",
    let: { reviewUserId: "$userId" },
    pipeline: [
      {
        $match: {
          $expr: {
            $eq: [{ $toString: "$_id" }, "$$reviewUserId"],
          },
        },
      },
      {
        $project: {
          name: 1,
          image: 1,
        },
      },
    ],
    as: "user",
  },
};

const userUnwindStage = {
  $unwind: {
    path: "$user",
    preserveNullAndEmptyArrays: true,
  },
};

export async function getReviewsByProductId(productId) {
  if (!ObjectId.isValid(productId)) {
    throw createReviewError("Invalid product ID.");
  }

  const reviews = getReviewCollection();
  const productObjectId = new ObjectId(productId);

  const [items, summary] = await Promise.all([
    reviews
      .aggregate([
        {
          $match: { productId: productObjectId },
        },
        userLookupStage,
        userUnwindStage,
        {
          $sort: { createdAt: -1 },
        },
        {
          $project: {
            _id: 1,
            productId: 1,
            userId: 1,
            orderId: 1,
            rating: 1,
            comment: 1,
            createdAt: 1,
            updatedAt: 1,
            userName: {
              $ifNull: ["$user.name", "GreenBasket Customer"],
            },
            userImage: {
              $ifNull: ["$user.image", ""],
            },
          },
        },
      ])
      .toArray(),
    reviews
      .aggregate([
        {
          $match: { productId: productObjectId },
        },
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" },
            reviewCount: { $sum: 1 },
          },
        },
      ])
      .toArray(),
  ]);

  return {
    reviews: items,
    averageRating: Math.round((summary[0]?.averageRating || 0) * 10) / 10,
    reviewCount: summary[0]?.reviewCount || 0,
  };
}

export async function getAllReviews({
  page = 1,
  limit = 12,
  productId = "",
} = {}) {
  const reviews = getReviewCollection();

  const matchStage = {};

  if (productId) {
    if (!ObjectId.isValid(productId)) {
      throw createReviewError("Invalid product ID.");
    }

    matchStage.productId = new ObjectId(productId);
  }

  const skip = (page - 1) * limit;

  const [result] = await reviews
    .aggregate([
      {
        $match: matchStage,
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
      userLookupStage,
      userUnwindStage,
      {
        $sort: { createdAt: -1 },
      },
      {
        $facet: {
          reviews: [
            { $skip: skip },
            { $limit: limit },
            {
              $project: {
                _id: 1,
                productId: 1,
                userId: 1,
                rating: 1,
                comment: 1,
                createdAt: 1,
                updatedAt: 1,
                productName: "$product.name",
                productImage: "$product.image",
                productCategory: "$product.category",
                userName: {
                  $ifNull: ["$user.name", "GreenBasket Customer"],
                },
                userImage: {
                  $ifNull: ["$user.image", ""],
                },
              },
            },
          ],
          totalCount: [{ $count: "total" }],
        },
      },
    ])
    .toArray();

  const total = result.totalCount[0]?.total || 0;

  return {
    reviews: result.reviews,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalReviews: total,
      limit,
    },
  };
}

export async function getReviewEligibility(userId, productId) {
  if (!ObjectId.isValid(productId)) {
    throw createReviewError("Invalid product ID.");
  }

  const product = await getPublicProductById(productId);

  if (!product) {
    throw createReviewError("Product not found.", 404);
  }

  const orders = getOrderCollection();
  const reviews = getReviewCollection();
  const productObjectId = new ObjectId(productId);

  const [order, existingReview] = await Promise.all([
    orders.findOne({
      customerId: userId,
      orderStatus: { $ne: "cancelled" },
      "items.productId": productObjectId,
    }),
    reviews.findOne({
      userId,
      productId: productObjectId,
    }),
  ]);

  return {
    hasPurchased: Boolean(order),
    hasReviewed: Boolean(existingReview),
    review: existingReview
      ? {
          _id: existingReview._id.toString(),
          productId: existingReview.productId.toString(),
          userId: existingReview.userId,
          rating: existingReview.rating,
          comment: existingReview.comment,
          createdAt: existingReview.createdAt,
          updatedAt: existingReview.updatedAt,
        }
      : null,
  };
}

export async function createReview(userId, productId, data) {
  if (!ObjectId.isValid(productId)) {
    throw createReviewError("Invalid product ID.");
  }

  const { errors, rating, comment } = validateReviewData(data);

  if (errors.length > 0) {
    throw createReviewError(errors[0]);
  }

  const product = await getPublicProductById(productId);

  if (!product) {
    throw createReviewError("Product not found.", 404);
  }

  const orders = getOrderCollection();
  const reviews = getReviewCollection();
  const productObjectId = new ObjectId(productId);

  const order = await orders.findOne({
    customerId: userId,
    orderStatus: { $ne: "cancelled" },
    "items.productId": productObjectId,
  });

  if (!order) {
    throw createReviewError(
      "You can only review products you have purchased.",
      403,
    );
  }

  const existingReview = await reviews.findOne({
    userId,
    productId: productObjectId,
  });

  if (existingReview) {
    throw createReviewError(
      "You have already reviewed this product. You can edit your review instead.",
      409,
    );
  }

  const now = new Date();

  const review = {
    productId: productObjectId,
    userId,
    orderId: order._id,
    rating,
    comment,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await reviews.insertOne(review);

    return {
      ...review,
      _id: result.insertedId,
    };
  } catch (error) {
    if (error?.code === 11000) {
      throw createReviewError(
        "You have already reviewed this product. You can edit your review instead.",
        409,
      );
    }

    throw error;
  }
}

export async function updateReview(userId, reviewId, data) {
  if (!ObjectId.isValid(reviewId)) {
    throw createReviewError("Invalid review ID.");
  }

  const { errors, rating, comment } = validateReviewData(data);

  if (errors.length > 0) {
    throw createReviewError(errors[0]);
  }

  const reviews = getReviewCollection();

  const updatedReview = await reviews.findOneAndUpdate(
    {
      _id: new ObjectId(reviewId),
      userId,
    },
    {
      $set: {
        rating,
        comment,
        updatedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );

  if (!updatedReview) {
    throw createReviewError("Review not found.", 404);
  }

  return updatedReview;
}

export async function deleteReview(userId, reviewId) {
  if (!ObjectId.isValid(reviewId)) {
    throw createReviewError("Invalid review ID.");
  }

  const reviews = getReviewCollection();

  const result = await reviews.deleteOne({
    _id: new ObjectId(reviewId),
    userId,
  });

  if (result.deletedCount === 0) {
    throw createReviewError("Review not found.", 404);
  }

  return { deleted: true };
}

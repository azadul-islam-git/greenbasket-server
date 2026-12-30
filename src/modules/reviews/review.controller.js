import { ObjectId } from "mongodb";

import { getPublicProductById } from "../products/product.service.js";

import {
  createReview,
  deleteReview,
  getAllReviews,
  getReviewEligibility,
  getReviewsByProductId,
  updateReview,
  validateReviewData,
} from "./review.service.js";

function handleServiceError(error, res) {
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  return null;
}

export async function getProductReviewsController(req, res, next) {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const product = await getPublicProductById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const result = await getReviewsByProductId(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Reviews retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getReviewEligibilityController(req, res, next) {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const result = await getReviewEligibility(req.user.id, req.params.id);

    return res.status(200).json({
      success: true,
      message: "Review eligibility retrieved successfully.",
      data: result,
    });
  } catch (error) {
    if (handleServiceError(error, res)) return;
    next(error);
  }
}

export async function createReviewController(req, res, next) {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const { errors } = validateReviewData(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const review = await createReview(req.user.id, req.params.id, req.body);

    return res.status(201).json({
      success: true,
      message: "Review created successfully.",
      data: review,
    });
  } catch (error) {
    if (handleServiceError(error, res)) return;
    next(error);
  }
}

export async function getAllReviewsController(req, res, next) {
  try {
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 12 : Number(req.query.limit);
    const productId = req.query.productId ?? "";

    if (typeof productId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid product filter.",
      });
    }

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    const result = await getAllReviews({
      page,
      limit,
      productId: productId.trim(),
    });

    return res.status(200).json({
      success: true,
      message: "Reviews retrieved successfully.",
      data: result.reviews,
      pagination: result.pagination,
    });
  } catch (error) {
    if (handleServiceError(error, res)) return;
    next(error);
  }
}

export async function updateReviewController(req, res, next) {
  try {
    const { errors } = validateReviewData(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const review = await updateReview(req.user.id, req.params.id, req.body);

    return res.status(200).json({
      success: true,
      message: "Review updated successfully.",
      data: review,
    });
  } catch (error) {
    if (handleServiceError(error, res)) return;
    next(error);
  }
}

export async function deleteReviewController(req, res, next) {
  try {
    const result = await deleteReview(req.user.id, req.params.id);

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully.",
      data: result,
    });
  } catch (error) {
    if (handleServiceError(error, res)) return;
    next(error);
  }
}

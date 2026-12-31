import { ObjectId } from "mongodb";

import {
  createProduct,
  getProductsByStoreId,
  updateProduct,
  deleteProduct,
  getPublicProducts,
  getPublicProductById,
  getProductFilterMeta,
} from "./product.service.js";

import {
  PRODUCT_CATEGORIES,
  validateProductData,
} from "./product.validation.js";

const ALLOWED_PRODUCT_SORTS = [
  "newest",
  "price_asc",
  "price_desc",
  "name_asc",
  "name_desc",
  "discount",
];

import { getStoreByManagerId } from "../stores/store.service.js";

export async function createProductController(req, res, next) {
  try {
    const errors = validateProductData(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Product validation failed.",
        errors,
      });
    }

    const store = await getStoreByManagerId(req.user.id);

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "No store is assigned to this manager.",
      });
    }

    const product = await createProduct({
      ...req.body,
      storeId: store._id,
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully.",
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyProductsController(req, res, next) {
  try {
    const store = await getStoreByManagerId(req.user.id);

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "No store is assigned to this manager.",
      });
    }

    const products = await getProductsByStoreId(store._id);

    return res.status(200).json({
      success: true,
      message: "Products retrieved successfully.",
      data: products,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProductController(req, res, next) {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }
    const errors = validateProductData(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Product validation failed.",
        errors,
      });
    }

    const store = await getStoreByManagerId(req.user.id);

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "No store is assigned to this manager.",
      });
    }

    const product = await updateProduct(req.params.id, store._id, req.body);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found in your store.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteProductController(req, res, next) {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const store = await getStoreByManagerId(req.user.id);

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "No store is assigned to this manager.",
      });
    }

    const deletedCount = await deleteProduct(req.params.id, store._id);

    if (deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found in your store.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublicProductsController(req, res, next) {
  try {
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 8 : Number(req.query.limit);

    const rawSearch = req.query.search ?? req.query.q ?? "";
    const rawCategory = req.query.category ?? "";
    const rawOffers = req.query.offers;
    const rawSort = req.query.sort ?? "newest";
    const rawMinPrice = req.query.minPrice;
    const rawMaxPrice = req.query.maxPrice;
    const rawInStock = req.query.inStock;
    const rawStoreId = req.query.storeId ?? "";

    if (
      typeof rawSearch !== "string" ||
      typeof rawCategory !== "string" ||
      typeof rawSort !== "string" ||
      (rawOffers !== undefined && typeof rawOffers !== "string") ||
      (rawMinPrice !== undefined && typeof rawMinPrice !== "string") ||
      (rawMaxPrice !== undefined && typeof rawMaxPrice !== "string") ||
      (rawInStock !== undefined && typeof rawInStock !== "string") ||
      typeof rawStoreId !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product filter parameters.",
      });
    }

    const search = rawSearch.trim();
    const category = rawCategory.trim();
    const sort = rawSort.trim() || "newest";
    const storeId = rawStoreId.trim();

    if (search.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search query is too long.",
      });
    }

    if (category && !PRODUCT_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product category.",
      });
    }

    if (!ALLOWED_PRODUCT_SORTS.includes(sort)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sort option.",
      });
    }

    if (
      rawOffers !== undefined &&
      !["true", "false", "1", "0"].includes(rawOffers)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid offers filter.",
      });
    }

    if (
      rawInStock !== undefined &&
      !["true", "false", "1", "0"].includes(rawInStock)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid stock filter.",
      });
    }

    const parsePrice = (rawValue, label) => {
      if (rawValue === undefined || rawValue.trim() === "") {
        return undefined;
      }

      const parsed = Number(rawValue);

      if (!Number.isFinite(parsed) || parsed < 0) {
        throw Object.assign(new Error(`Invalid ${label} price.`), {
          statusCode: 400,
        });
      }

      return parsed;
    };

    let minPrice;
    let maxPrice;

    try {
      minPrice = parsePrice(rawMinPrice, "minimum");
      maxPrice = parsePrice(rawMaxPrice, "maximum");
    } catch (error) {
      return res.status(error.statusCode || 400).json({
        success: false,
        message: error.message,
      });
    }

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum price cannot be greater than maximum price.",
      });
    }

    if (storeId && !ObjectId.isValid(storeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid store ID.",
      });
    }

    const offers = rawOffers === "true" || rawOffers === "1";
    const inStock = rawInStock === "true" || rawInStock === "1";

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

    const result = await getPublicProducts({
      page,
      limit,
      search,
      category,
      offers,
      minPrice,
      maxPrice,
      inStock,
      storeId,
      sort,
    });

    return res.status(200).json({
      success: true,
      message: "Products retrieved successfully.",
      data: result.products,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductFilterMetaController(req, res, next) {
  try {
    const meta = await getProductFilterMeta();

    return res.status(200).json({
      success: true,
      message: "Product filter metadata retrieved successfully.",
      data: meta,
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublicProductByIdController(req, res, next) {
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

    return res.status(200).json({
      success: true,
      message: "Product retrieved successfully.",
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

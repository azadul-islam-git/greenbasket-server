import { ObjectId } from "mongodb";

import {
  createProduct,
  getProductsByStoreId,
  updateProduct,
  deleteProduct,
} from "./product.service.js";

import { validateProductData } from "./product.validation.js";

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

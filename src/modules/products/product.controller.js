import { createProduct } from "./product.service.js";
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

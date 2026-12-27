import { createStore } from "./store.service.js";
import { validateStoreData } from "./store.validation.js";

export async function createStoreController(req, res, next) {
  try {
    const errors = validateStoreData(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Store validation failed.",
        errors,
      });
    }

    const store = await createStore(req.body);

    return res.status(201).json({
      success: true,
      message: "Store created successfully.",
      data: store,
    });
  } catch (error) {
    next(error);
  }
}

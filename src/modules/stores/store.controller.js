import {
  createStore,
  getStoreByManagerId,
  getStoreManagerById,
  getAvailableStoreManagers,
  getPublicStores,
} from "./store.service.js";

import { validateStoreData } from "./store.validation.js";

export async function getPublicStoresController(req, res, next) {
  try {
    const stores = await getPublicStores();

    return res.status(200).json({
      success: true,
      message: "Stores retrieved successfully.",
      data: stores,
    });
  } catch (error) {
    next(error);
  }
}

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

    const manager = await getStoreManagerById(req.body.managerId);

    if (!manager) {
      return res.status(404).json({
        success: false,
        message: "Store manager account not found.",
      });
    }

    if (manager.isActive === false) {
      return res.status(400).json({
        success: false,
        message: "Cannot assign a store to a deactivated manager.",
      });
    }

    const existingStore = await getStoreByManagerId(req.body.managerId);

    if (existingStore) {
      return res.status(409).json({
        success: false,
        message: "This manager already has an assigned store.",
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

export async function getAvailableStoreManagersController(req, res, next) {
  try {
    const managers = await getAvailableStoreManagers();

    return res.status(200).json({
      success: true,
      message: "Available store managers retrieved successfully.",
      data: managers,
    });
  } catch (error) {
    next(error);
  }
}

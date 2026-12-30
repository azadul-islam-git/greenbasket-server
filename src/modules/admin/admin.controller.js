import {
  createStoreManager,
  getAdminDashboardStats,
  getAllStoreManagers,
  updateStoreManagerStatus,
  getAllTransactions,
} from "./admin.service.js";

export async function getAdminDashboardStatsController(req, res, next) {
  try {
    const statistics = await getAdminDashboardStats();

    res.status(200).json({
      success: true,
      message: "Admin dashboard statistics retrieved successfully.",
      statistics,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAllStoreManagersController(req, res, next) {
  try {
    const managers = await getAllStoreManagers();

    res.status(200).json({
      success: true,
      message: "Store managers retrieved successfully.",
      data: managers,
    });
  } catch (error) {
    next(error);
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createStoreManagerController(req, res, next) {
  try {
    const { name, email, password } = req.body ?? {};

    const errors = [];

    if (typeof name !== "string" || name.trim().length < 2) {
      errors.push("Name must be at least 2 characters long.");
    }

    if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
      errors.push("Please provide a valid email address.");
    }

    if (
      typeof password !== "string" ||
      password.length < 6 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password)
    ) {
      errors.push(
        "Password must be at least 6 characters and include uppercase and lowercase letters.",
      );
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const manager = await createStoreManager({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });

    return res.status(201).json({
      success: true,
      message: "Store manager created successfully.",
      data: manager,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
}

export async function updateStoreManagerStatusController(req, res, next) {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Account status must be a boolean value.",
      });
    }

    const result = await updateStoreManagerStatus(req.params.id, isActive);

    res.status(200).json({
      success: true,
      message: `Store manager account ${isActive ? "activated" : "deactivated"} successfully.`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

const ALLOWED_PAYMENT_STATUSES = ["unpaid", "pending", "paid", "failed"];

export async function getAllTransactionsController(req, res, next) {
  try {
    const { paymentStatus = "" } = req.query;

    if (
      typeof paymentStatus !== "string" ||
      (paymentStatus && !ALLOWED_PAYMENT_STATUSES.includes(paymentStatus))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status filter.",
      });
    }

    const transactions = await getAllTransactions(paymentStatus);

    res.status(200).json({
      success: true,
      message: "Transactions retrieved successfully.",
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
}

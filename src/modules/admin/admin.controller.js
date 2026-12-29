import {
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

export async function getAllTransactionsController(req, res, next) {
  try {
    const { paymentStatus = "" } = req.query;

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

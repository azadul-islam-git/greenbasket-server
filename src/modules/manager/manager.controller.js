import { getManagerDashboardStats } from "./manager.service.js";

export async function getManagerDashboardStatsController(req, res, next) {
  try {
    const statistics = await getManagerDashboardStats(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Manager dashboard statistics retrieved successfully.",
      statistics,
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

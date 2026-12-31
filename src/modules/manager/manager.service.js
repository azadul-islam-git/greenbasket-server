import { getProductCollection } from "../products/product.model.js";
import { getOrderCollection } from "../orders/order.model.js";
import { getStoreByManagerId } from "../stores/store.service.js";

const LOW_STOCK_THRESHOLD = 5;

export async function getManagerDashboardStats(managerId) {
  const store = await getStoreByManagerId(managerId);

  if (!store) {
    const error = new Error("No store is assigned to this manager.");
    error.statusCode = 404;
    throw error;
  }

  const products = getProductCollection();
  const orders = getOrderCollection();

  const now = new Date();
  const startDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6),
  );

  const [productStatsResult, orderFacetResult] = await Promise.all([
    products
      .aggregate([
        {
          $match: {
            storeId: store._id,
          },
        },
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            availableProducts: {
              $sum: {
                $cond: [{ $gt: ["$stock", LOW_STOCK_THRESHOLD] }, 1, 0],
              },
            },
            lowStockProducts: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $gt: ["$stock", 0] },
                      { $lte: ["$stock", LOW_STOCK_THRESHOLD] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            outOfStockProducts: {
              $sum: {
                $cond: [{ $eq: ["$stock", 0] }, 1, 0],
              },
            },
            inventoryValue: {
              $sum: {
                $multiply: [
                  { $ifNull: ["$discountedPrice", "$price"] },
                  "$stock",
                ],
              },
            },
          },
        },
      ])
      .toArray(),
    orders
      .aggregate([
        {
          $match: {
            storeId: store._id,
          },
        },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalOrders: { $sum: 1 },
                  pendingOrders: {
                    $sum: {
                      $cond: [{ $eq: ["$orderStatus", "pending"] }, 1, 0],
                    },
                  },
                  completedOrders: {
                    $sum: {
                      $cond: [{ $eq: ["$orderStatus", "delivered"] }, 1, 0],
                    },
                  },
                  totalSales: {
                    $sum: {
                      $cond: [
                        { $eq: ["$orderStatus", "delivered"] },
                        "$total",
                        0,
                      ],
                    },
                  },
                  paidRevenue: {
                    $sum: {
                      $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$total", 0],
                    },
                  },
                },
              },
            ],
            ordersByStatus: [
              {
                $group: {
                  _id: "$orderStatus",
                  count: { $sum: 1 },
                },
              },
            ],
            salesTrend: [
              {
                $match: {
                  createdAt: { $gte: startDate },
                  orderStatus: { $ne: "cancelled" },
                },
              },
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: "%Y-%m-%d",
                      date: "$createdAt",
                      timezone: "UTC",
                    },
                  },
                  orders: { $sum: 1 },
                  revenue: {
                    $sum: {
                      $cond: [
                        { $eq: ["$paymentStatus", "paid"] },
                        "$total",
                        0,
                      ],
                    },
                  },
                },
              },
            ],
            topSellingProducts: [
              {
                $match: {
                  orderStatus: { $ne: "cancelled" },
                },
              },
              {
                $unwind: "$items",
              },
              {
                $group: {
                  _id: "$items.name",
                  quantity: { $sum: "$items.quantity" },
                  revenue: { $sum: "$items.total" },
                },
              },
              {
                $sort: {
                  quantity: -1,
                  revenue: -1,
                },
              },
              {
                $limit: 5,
              },
            ],
          },
        },
      ])
      .toArray(),
  ]);

  const productStats = productStatsResult[0] || {};
  const orderFacets = orderFacetResult[0] || {};
  const summary = orderFacets.summary?.[0] || {};

  const trendMap = new Map(
    (orderFacets.salesTrend || []).map((item) => [item._id, item]),
  );

  const salesTrend = Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(startDate);
    date.setUTCDate(startDate.getUTCDate() + index);

    const key = date.toISOString().slice(0, 10);
    const row = trendMap.get(key);

    return {
      date: key,
      orders: row?.orders || 0,
      revenue: row?.revenue || 0,
    };
  });

  return {
    storeName: store.name,
    totalProducts: productStats.totalProducts || 0,
    availableProducts: productStats.availableProducts || 0,
    lowStockProducts: productStats.lowStockProducts || 0,
    outOfStockProducts: productStats.outOfStockProducts || 0,
    inventoryValue: productStats.inventoryValue || 0,
    totalOrders: summary.totalOrders || 0,
    pendingOrders: summary.pendingOrders || 0,
    completedOrders: summary.completedOrders || 0,
    totalSales: summary.totalSales || 0,
    paidRevenue: summary.paidRevenue || 0,
    ordersByStatus: (orderFacets.ordersByStatus || []).map((item) => ({
      status: item._id || "unknown",
      count: item.count,
    })),
    salesTrend,
    topSellingProducts: (orderFacets.topSellingProducts || []).map((item) => ({
      name: item._id || "Unknown Product",
      quantity: item.quantity,
      revenue: item.revenue,
    })),
  };
}

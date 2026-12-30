import { ObjectId } from "mongodb";
import { getUserCollection } from "./admin.model.js";

import { getProductCollection } from "../products/product.model.js";
import { getStoreCollection } from "../stores/store.model.js";
import { getOrderCollection } from "../orders/order.model.js";

export async function getAdminDashboardStats() {
  const users = getUserCollection();
  const products = getProductCollection();
  const stores = getStoreCollection();
  const orders = getOrderCollection();

  const [
    totalCustomers,
    totalStoreManagers,
    totalStores,
    totalProducts,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    revenueResult,
  ] = await Promise.all([
    users.countDocuments({ role: "normal_user" }),
    users.countDocuments({ role: "store_manager" }),
    stores.countDocuments(),
    products.countDocuments(),
    orders.countDocuments(),
    orders.countDocuments({ orderStatus: "pending" }),
    orders.countDocuments({ orderStatus: "delivered" }),
    orders
      .aggregate([
        {
          $match: {
            paymentStatus: "paid",
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$total" },
          },
        },
      ])
      .toArray(),
  ]);

  return {
    totalCustomers,
    totalStoreManagers,
    totalStores,
    totalProducts,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    totalRevenue: revenueResult[0]?.totalRevenue || 0,
  };
}

export async function getAllStoreManagers() {
  const users = getUserCollection();

  const managers = await users
    .find(
      { role: "store_manager" },
      {
        projection: {
          name: 1,
          email: 1,
          image: 1,
          isActive: 1,
          createdAt: 1,
        },
      },
    )
    .sort({ createdAt: -1 })
    .toArray();

  return managers.map((manager) => ({
    _id: manager._id.toString(),
    name: manager.name,
    email: manager.email,
    image: manager.image || "",
    isActive: manager.isActive !== false,
    createdAt: manager.createdAt,
  }));
}

export async function updateStoreManagerStatus(managerId, isActive) {
  const users = getUserCollection();

  if (!ObjectId.isValid(managerId)) {
    const error = new Error("Invalid store manager ID.");
    error.statusCode = 400;
    throw error;
  }

  const result = await users.updateOne(
    {
      _id: new ObjectId(managerId),
      role: "store_manager",
    },
    {
      $set: {
        isActive,
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const error = new Error("Store manager not found.");
    error.statusCode = 404;
    throw error;
  }

  return {
    managerId,
    isActive,
  };
}

export async function getAllTransactions(paymentStatus = "") {
  const orders = getOrderCollection();

  const matchStage = {};

  if (paymentStatus) {
    matchStage.paymentStatus = paymentStatus;
  }

  const transactions = await orders
    .aggregate([
      {
        $match: matchStage,
      },
      {
        $lookup: {
          from: "user",
          let: {
            customerId: "$customerId",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: [{ $toString: "$_id" }, "$$customerId"],
                },
              },
            },
            {
              $project: {
                name: 1,
                email: 1,
              },
            },
          ],
          as: "customer",
        },
      },
      {
        $unwind: {
          path: "$customer",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          transactionId: { $ifNull: ["$transactionId", "N/A"] },
          orderNumber: { $toString: "$_id" },
          customerName: {
            $ifNull: ["$customer.name", "Unknown Customer"],
          },
          customerEmail: {
            $ifNull: ["$customer.email", ""],
          },
          amount: "$total",
          paymentStatus: 1,
          paymentMethod: 1,
          createdAt: 1,
        },
      },
      {
        $sort: {
          createdAt: -1,
        },
      },
    ])
    .toArray();

  return transactions;
}

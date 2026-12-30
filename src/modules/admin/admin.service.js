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

export async function createStoreManager({ name, email, password }) {
  const authUrl = process.env.BETTER_AUTH_URL;

  if (!authUrl) {
    const error = new Error("Authentication service URL is not configured.");
    error.statusCode = 500;
    throw error;
  }

  const normalizedUrl = authUrl.replace(/\/$/, "");

  let response;

  try {
    response = await fetch(`${normalizedUrl}/api/auth/sign-up/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: normalizedUrl,
      },
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: "store_manager",
      }),
    });
  } catch {
    const error = new Error(
      "Authentication service is unavailable. Please try again.",
    );
    error.statusCode = 502;
    throw error;
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof result.message === "string" && result.message.trim()
        ? result.message
        : "Failed to create the store manager account.";

    const error = new Error(message);

    if (response.status === 409 || /already exists|already registered/i.test(message)) {
      error.statusCode = 409;
    } else if (response.status === 422 || response.status === 400) {
      error.statusCode = 400;
    } else {
      error.statusCode = 500;
    }

    throw error;
  }

  const user = result.user;

  if (!user) {
    const error = new Error(
      "The store manager account was created but no account data was returned.",
    );
    error.statusCode = 502;
    throw error;
  }

  return {
    _id: user.id || user._id,
    name: user.name || name.trim(),
    email: user.email || email.trim().toLowerCase(),
    image: user.image || "",
    isActive: true,
    createdAt: user.createdAt || new Date().toISOString(),
  };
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

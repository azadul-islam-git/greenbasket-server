import { ObjectId } from "mongodb";

import { getOrderCollection } from "./order.model.js";
import { getProductCollection } from "../products/product.model.js";

const DELIVERY_FEE = 60;

// Allowed status transitions for the order lifecycle.
// Pending -> Confirmed -> Processing -> Ready for Delivery -> Out for Delivery -> Delivered
// Pending/Confirmed/Processing may be cancelled (stock is restored once).
const ORDER_STATUS_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["ready_for_delivery", "cancelled"],
  ready_for_delivery: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};

function createServiceError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function restoreOrderStock(products, order) {
  for (const item of order.items) {
    await products.updateOne(
      { _id: new ObjectId(item.productId) },
      {
        $inc: { stock: item.quantity },
        $set: { updatedAt: new Date() },
      },
    );
  }
}

export async function createOrders(
  customerId,
  items,
  deliveryAddress,
  phone,
  paymentMethod,
) {
  const orders = getOrderCollection();
  const products = getProductCollection();

  // Combine duplicate product entries.
  const quantities = new Map();

  for (const item of items) {
    const productId = String(item.productId);
    const quantity = Number(item.quantity);

    if (!ObjectId.isValid(productId)) {
      throw createServiceError("Invalid product ID.");
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw createServiceError("Invalid product quantity.");
    }

    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }

  const orderItems = [];
  const reservedProducts = [];
  let orderDocuments = [];

  try {
    // Verify products and prepare order items.
    for (const [productId, quantity] of quantities) {
      const product = await products.findOne({
        _id: new ObjectId(productId),
      });

      if (!product) {
        throw createServiceError(
          "A product in your cart no longer exists.",
          404,
        );
      }

      if (product.stock < quantity) {
        throw createServiceError(
          `Insufficient stock for ${product.name}. Available: ${product.stock}.`,
          409,
        );
      }

      const unitPrice =
        product.discountedPrice != null
          ? product.discountedPrice
          : product.price;

      orderItems.push({
        productId: product._id,
        name: product.name,
        image: product.image,
        unit: product.unit,
        price: unitPrice,
        quantity,
        total: unitPrice * quantity,
        storeId: product.storeId,
      });
    }

    // Reserve stock using conditional updates.
    for (const item of orderItems) {
      const result = await products.updateOne(
        {
          _id: item.productId,
          stock: { $gte: item.quantity },
        },
        {
          $inc: { stock: -item.quantity },
          $set: { updatedAt: new Date() },
        },
      );

      if (result.modifiedCount !== 1) {
        throw createServiceError(
          `Stock changed while placing your order for ${item.name}. Please try again.`,
          409,
        );
      }

      reservedProducts.push(item);
    }

    // Group products by store.
    const storeGroups = new Map();

    for (const item of orderItems) {
      const storeId = item.storeId.toString();

      if (!storeGroups.has(storeId)) {
        storeGroups.set(storeId, []);
      }

      storeGroups.get(storeId).push(item);
    }

    const now = new Date();

    orderDocuments = Array.from(storeGroups.entries()).map(
      ([storeId, storeItems], index) => {
        const subtotal = storeItems.reduce(
          (total, item) => total + item.total,
          0,
        );

        // Charge the delivery fee only once per checkout.
        const deliveryFee = index === 0 ? DELIVERY_FEE : 0;

        return {
          _id: new ObjectId(),
          customerId,
          storeId: new ObjectId(storeId),
          items: storeItems.map(({ storeId: ignored, ...item }) => item),
          deliveryAddress,
          phone,
          paymentMethod,
          paymentStatus: paymentMethod === "cod" ? "unpaid" : "pending",
          orderStatus: "pending",
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          createdAt: now,
          updatedAt: now,
        };
      },
    );

    await orders.insertMany(orderDocuments);

    return orderDocuments;
  } catch (error) {
    await orders
      .deleteMany({
        _id: { $in: orderDocuments.map((order) => order._id) },
      })
      .catch(() => {});

    for (const item of reservedProducts) {
      await products.updateOne(
        { _id: item.productId },
        {
          $inc: { stock: item.quantity },
          $set: { updatedAt: new Date() },
        },
      );
    }

    throw error;
  }
}

// Retrieve customer orders with their corresponding store names.
export async function getOrdersByCustomerId(customerId) {
  const orders = getOrderCollection();

  return orders
    .aggregate([
      {
        $match: { customerId },
      },
      {
        $lookup: {
          from: "stores",
          localField: "storeId",
          foreignField: "_id",
          as: "store",
        },
      },
      {
        $unwind: {
          path: "$store",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          storeName: {
            $ifNull: ["$store.name", "Unknown Store"],
          },
        },
      },
      {
        $project: {
          store: 0,
        },
      },
      {
        $sort: { createdAt: -1 },
      },
    ])
    .toArray();
}

// Retrieve orders belonging to a store with customer information.
export async function getOrdersByStoreId(storeId) {
  const orders = getOrderCollection();

  return orders
    .aggregate([
      {
        $match: {
          storeId: new ObjectId(storeId),
        },
      },
      {
        $lookup: {
          from: "user",
          let: { customerId: "$customerId" },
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
        $addFields: {
          customerName: {
            $ifNull: ["$customer.name", "Unknown Customer"],
          },
          customerEmail: {
            $ifNull: ["$customer.email", ""],
          },
        },
      },
      {
        $project: {
          customer: 0,
        },
      },
      {
        $sort: {
          createdAt: -1,
        },
      },
    ])
    .toArray();
}

// Update an order's status for a particular store.
export async function updateOrderStatus(orderId, storeId, orderStatus) {
  const orders = getOrderCollection();
  const products = getProductCollection();
  const storeObjectId = new ObjectId(storeId);

  const order = await orders.findOne({
    _id: new ObjectId(orderId),
    storeId: storeObjectId,
  });

  if (!order) {
    return null;
  }

  if (order.orderStatus === orderStatus) {
    return order;
  }

  const allowedStatuses = ORDER_STATUS_TRANSITIONS[order.orderStatus] || [];

  if (!allowedStatuses.includes(orderStatus)) {
    throw createServiceError(
      `Cannot change order status from ${order.orderStatus} to ${orderStatus}.`,
      400,
    );
  }

  const updateFields = {
    orderStatus,
    updatedAt: new Date(),
  };

  // Cash on Delivery orders are paid once delivered.
  if (orderStatus === "delivered" && order.paymentMethod === "cod") {
    updateFields.paymentStatus = "paid";
  }

  const updatedOrder = await orders.findOneAndUpdate(
    {
      _id: order._id,
      storeId: storeObjectId,
      orderStatus: order.orderStatus,
    },
    {
      $set: updateFields,
    },
    {
      returnDocument: "after",
    },
  );

  if (!updatedOrder) {
    throw createServiceError(
      "Order status changed while updating. Please refresh and try again.",
      409,
    );
  }

  // Restore stock exactly once when the order transitions to cancelled.
  if (orderStatus === "cancelled") {
    await restoreOrderStock(products, updatedOrder);
  }

  return updatedOrder;
}

// Cancel a pending COD order belonging to a customer.
export async function cancelCustomerOrder(orderId, customerId) {
  const orders = getOrderCollection();
  const products = getProductCollection();
  const orderObjectId = new ObjectId(orderId);

  const existingOrder = await orders.findOne({
    _id: orderObjectId,
    customerId,
  });

  if (!existingOrder) {
    throw createServiceError("Order not found.", 404);
  }

  if (
    existingOrder.orderStatus !== "pending" ||
    existingOrder.paymentMethod !== "cod" ||
    existingOrder.paymentStatus !== "unpaid"
  ) {
    throw createServiceError(
      "This order can no longer be cancelled. Only pending Cash on Delivery orders can be cancelled.",
      400,
    );
  }

  const order = await orders.findOneAndUpdate(
    {
      _id: orderObjectId,
      customerId,
      orderStatus: "pending",
      paymentMethod: "cod",
      paymentStatus: "unpaid",
    },
    {
      $set: {
        orderStatus: "cancelled",
        updatedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );

  if (!order) {
    throw createServiceError(
      "Order status changed while cancelling. Please refresh and try again.",
      409,
    );
  }

  // Restore the stock of every product in the cancelled order.
  await restoreOrderStock(products, order);

  return order;
}

// Aggregated overview statistics for a customer's dashboard.
export async function getCustomerOrderStats(customerId) {
  const orders = getOrderCollection();

  const now = new Date();
  const startDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6),
  );

  const [facets] = await orders
    .aggregate([
      {
        $match: {
          customerId,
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
                cancelledOrders: {
                  $sum: {
                    $cond: [{ $eq: ["$orderStatus", "cancelled"] }, 1, 0],
                  },
                },
                totalSpent: {
                  $sum: {
                    $cond: [
                      { $ne: ["$orderStatus", "cancelled"] },
                      "$total",
                      0,
                    ],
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
          spendingTrend: [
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
                revenue: { $sum: "$total" },
              },
            },
          ],
          topStores: [
            {
              $match: {
                orderStatus: { $ne: "cancelled" },
              },
            },
            {
              $group: {
                _id: "$storeId",
                orders: { $sum: 1 },
                revenue: { $sum: "$total" },
              },
            },
            {
              $lookup: {
                from: "stores",
                localField: "_id",
                foreignField: "_id",
                as: "store",
              },
            },
            {
              $unwind: {
                path: "$store",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                _id: 0,
                storeName: { $ifNull: ["$store.name", "Unknown Store"] },
                orders: 1,
                revenue: 1,
              },
            },
            {
              $sort: {
                revenue: -1,
                orders: -1,
              },
            },
            {
              $limit: 5,
            },
          ],
          recentOrders: [
            {
              $sort: {
                createdAt: -1,
              },
            },
            {
              $limit: 5,
            },
            {
              $lookup: {
                from: "stores",
                localField: "storeId",
                foreignField: "_id",
                as: "store",
              },
            },
            {
              $unwind: {
                path: "$store",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                storeName: { $ifNull: ["$store.name", "Unknown Store"] },
                total: 1,
                orderStatus: 1,
                paymentStatus: 1,
                paymentMethod: 1,
                createdAt: 1,
              },
            },
          ],
        },
      },
    ])
    .toArray();

  const summary = facets?.summary?.[0] || {};

  const trendMap = new Map(
    (facets?.spendingTrend || []).map((item) => [item._id, item]),
  );

  const spendingTrend = Array.from({ length: 7 }).map((_, index) => {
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
    totalOrders: summary.totalOrders || 0,
    pendingOrders: summary.pendingOrders || 0,
    completedOrders: summary.completedOrders || 0,
    cancelledOrders: summary.cancelledOrders || 0,
    totalSpent: summary.totalSpent || 0,
    ordersByStatus: (facets?.ordersByStatus || []).map((item) => ({
      status: item._id || "unknown",
      count: item.count,
    })),
    spendingTrend,
    topStores: facets?.topStores || [],
    recentOrders: facets?.recentOrders || [],
  };
}

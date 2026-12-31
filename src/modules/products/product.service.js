import { ObjectId } from "mongodb";

import { getProductCollection } from "./product.model.js";
import { PRODUCT_CATEGORIES } from "./product.validation.js";

export async function createProduct(productData) {
  const products = getProductCollection();

  const product = {
    name: productData.name.trim(),
    description: productData.description.trim(),
    category: productData.category,
    storeId: new ObjectId(productData.storeId),
    image: productData.image,
    price: Number(productData.price),
    discountedPrice:
      productData.discountedPrice === undefined ||
      productData.discountedPrice === null ||
      productData.discountedPrice === ""
        ? null
        : Number(productData.discountedPrice),
    unit: productData.unit.trim(),
    stock: Number(productData.stock),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await products.insertOne(product);

  return {
    ...product,
    _id: result.insertedId,
  };
}

export async function getProductsByStoreId(storeId) {
  const products = getProductCollection();

  return products
    .find({ storeId: new ObjectId(storeId) })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function updateProduct(productId, storeId, productData) {
  const products = getProductCollection();

  const updateData = {
    name: productData.name.trim(),
    description: productData.description.trim(),
    category: productData.category,
    image: productData.image,
    price: Number(productData.price),
    discountedPrice:
      productData.discountedPrice === undefined ||
      productData.discountedPrice === null ||
      productData.discountedPrice === ""
        ? null
        : Number(productData.discountedPrice),
    unit: productData.unit.trim(),
    stock: Number(productData.stock),
    updatedAt: new Date(),
  };

  const result = await products.findOneAndUpdate(
    {
      _id: new ObjectId(productId),
      storeId: new ObjectId(storeId),
    },
    {
      $set: updateData,
    },
    {
      returnDocument: "after",
    },
  );

  return result;
}

export async function deleteProduct(productId, storeId) {
  const products = getProductCollection();

  const result = await products.deleteOne({
    _id: new ObjectId(productId),
    storeId: new ObjectId(storeId),
  });

  return result.deletedCount;
}

const reviewStatsLookupStages = [
  {
    $lookup: {
      from: "reviews",
      let: { productId: "$_id" },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ["$productId", "$$productId"] },
          },
        },
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" },
            reviewCount: { $sum: 1 },
          },
        },
      ],
      as: "reviewStats",
    },
  },
  {
    $addFields: {
      averageRating: {
        $round: [
          { $ifNull: [{ $arrayElemAt: ["$reviewStats.averageRating", 0] }, 0] },
          1,
        ],
      },
      reviewCount: {
        $ifNull: [{ $arrayElemAt: ["$reviewStats.reviewCount", 0] }, 0],
      },
    },
  },
];

const PRODUCT_SORT_OPTIONS = {
  newest: { createdAt: -1 },
  price_asc: { effectivePrice: 1, createdAt: -1 },
  price_desc: { effectivePrice: -1, createdAt: -1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
  discount: { discountAmount: -1, createdAt: -1 },
};

export async function getPublicProducts({
  page = 1,
  limit = 8,
  search = "",
  category = "",
  offers = false,
  minPrice,
  maxPrice,
  inStock = false,
  storeId = "",
  sort = "newest",
} = {}) {
  const products = getProductCollection();

  const skip = (page - 1) * limit;

  const conditions = [{ "store.status": "active" }];

  const trimmedSearch = search.trim();

  if (trimmedSearch) {
    conditions.push({
      $or: [
        {
          name: {
            $regex: trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            $options: "i",
          },
        },
        {
          description: {
            $regex: trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            $options: "i",
          },
        },
      ],
    });
  }

  if (category.trim()) {
    conditions.push({ category: category.trim() });
  }

  if (offers) {
    conditions.push({
      $expr: {
        $and: [
          { $ne: ["$discountedPrice", null] },
          { $gt: ["$discountedPrice", 0] },
          { $lt: ["$discountedPrice", "$price"] },
        ],
      },
    });
  }

  if (storeId) {
    conditions.push({ "store._id": new ObjectId(storeId) });
  }

  if (inStock) {
    conditions.push({ stock: { $gt: 0 } });
  }

  if (Number.isFinite(minPrice)) {
    conditions.push({ effectivePrice: { $gte: minPrice } });
  }

  if (Number.isFinite(maxPrice)) {
    conditions.push({ effectivePrice: { $lte: maxPrice } });
  }

  const matchConditions =
    conditions.length === 1 ? conditions[0] : { $and: conditions };

  const sortStage = PRODUCT_SORT_OPTIONS[sort] || PRODUCT_SORT_OPTIONS.newest;

  const pipeline = [
    {
      $lookup: {
        from: "stores",
        localField: "storeId",
        foreignField: "_id",
        as: "store",
      },
    },
    {
      $unwind: "$store",
    },
    {
      $addFields: {
        effectivePrice: { $ifNull: ["$discountedPrice", "$price"] },
        discountAmount: {
          $subtract: ["$price", { $ifNull: ["$discountedPrice", "$price"] }],
        },
      },
    },
    {
      $match: matchConditions,
    },
    {
      $sort: sortStage,
    },
    {
      $facet: {
        products: [
          { $skip: skip },
          { $limit: limit },
          ...reviewStatsLookupStages,
          {
            $project: {
              name: 1,
              description: 1,
              category: 1,
              image: 1,
              price: 1,
              discountedPrice: 1,
              unit: 1,
              stock: 1,
              storeId: 1,
              storeName: "$store.name",
              averageRating: 1,
              reviewCount: 1,
              createdAt: 1,
            },
          },
        ],
        totalCount: [{ $count: "total" }],
      },
    },
  ];

  const [result] = await products.aggregate(pipeline).toArray();

  const total = result.totalCount[0]?.total || 0;

  return {
    products: result.products,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalProducts: total,
      limit,
    },
  };
}

export async function getPublicProductById(productId) {
  const products = getProductCollection();

  if (!ObjectId.isValid(productId)) {
    return null;
  }

  const pipeline = [
    {
      $match: {
        _id: new ObjectId(productId),
      },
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
      $unwind: "$store",
    },
    {
      $match: {
        "store.status": "active",
      },
    },
    ...reviewStatsLookupStages,
    {
      $project: {
        name: 1,
        description: 1,
        category: 1,
        image: 1,
        price: 1,
        discountedPrice: 1,
        unit: 1,
        stock: 1,
        storeId: 1,
        storeName: "$store.name",
        averageRating: 1,
        reviewCount: 1,
        createdAt: 1,
      },
    },
  ];

  const [product] = await products.aggregate(pipeline).toArray();

  return product || null;
}

export async function getProductFilterMeta() {
  const products = getProductCollection();

  const [result] = await products
    .aggregate([
      {
        $lookup: {
          from: "stores",
          localField: "storeId",
          foreignField: "_id",
          as: "store",
        },
      },
      {
        $unwind: "$store",
      },
      {
        $match: {
          "store.status": "active",
        },
      },
      {
        $addFields: {
          effectivePrice: { $ifNull: ["$discountedPrice", "$price"] },
        },
      },
      {
        $group: {
          _id: null,
          minPrice: { $min: "$effectivePrice" },
          maxPrice: { $max: "$effectivePrice" },
          productCount: { $sum: 1 },
        },
      },
    ])
    .toArray();

  return {
    categories: PRODUCT_CATEGORIES,
    priceRange: {
      min: result?.minPrice ?? 0,
      max: result?.maxPrice ?? 0,
    },
    productCount: result?.productCount ?? 0,
  };
}

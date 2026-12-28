import { ObjectId } from "mongodb";

import { getProductCollection } from "./product.model.js";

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

export async function getPublicProducts(
  page = 1,
  limit = 8,
  search = "",
  category = "",
) {
  const products = getProductCollection();

  const skip = (page - 1) * limit;

  const matchConditions = {
    "store.status": "active",
  };

  if (search.trim()) {
    matchConditions.name = {
      $regex: search.trim(),
      $options: "i",
    };
  }

  if (category.trim()) {
    matchConditions.category = category.trim();
  }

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
      $match: matchConditions,
    },
    {
      $sort: {
        createdAt: -1,
      },
    },
    {
      $facet: {
        products: [
          { $skip: skip },
          { $limit: limit },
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
        createdAt: 1,
      },
    },
  ];

  const [product] = await products.aggregate(pipeline).toArray();

  return product || null;
}

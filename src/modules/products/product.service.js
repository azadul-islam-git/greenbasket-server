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

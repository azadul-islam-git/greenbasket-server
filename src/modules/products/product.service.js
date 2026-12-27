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

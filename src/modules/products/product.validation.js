import { ObjectId } from "mongodb";

export function validateProductData(data) {
  const errors = [];

  if (!data.name || typeof data.name !== "string" || !data.name.trim()) {
    errors.push("Product name is required.");
  }

  if (
    !data.description ||
    typeof data.description !== "string" ||
    !data.description.trim()
  ) {
    errors.push("Product description is required.");
  }

  if (
    !data.category ||
    typeof data.category !== "string" ||
    !data.category.trim()
  ) {
    errors.push("Product category is required.");
  }

  if (!data.storeId || !ObjectId.isValid(data.storeId)) {
    errors.push("A valid store ID is required.");
  }

  if (!data.image || typeof data.image !== "string" || !data.image.trim()) {
    errors.push("Product image is required.");
  }

  if (
    data.price === undefined ||
    data.price === null ||
    data.price === "" ||
    !Number.isFinite(Number(data.price)) ||
    Number(data.price) <= 0
  ) {
    errors.push("Product price must be greater than zero.");
  }

  if (
    data.discountedPrice !== undefined &&
    data.discountedPrice !== null &&
    data.discountedPrice !== "" &&
    (!Number.isFinite(Number(data.discountedPrice)) ||
      Number(data.discountedPrice) <= 0 ||
      Number(data.discountedPrice) >= Number(data.price))
  ) {
    errors.push(
      "Discounted price must be greater than zero and less than the regular price.",
    );
  }

  if (!data.unit || typeof data.unit !== "string" || !data.unit.trim()) {
    errors.push("Product unit is required.");
  }

  if (
    data.stock === undefined ||
    data.stock === null ||
    data.stock === "" ||
    !Number.isInteger(Number(data.stock)) ||
    Number(data.stock) < 0
  ) {
    errors.push("Product stock must be a non-negative integer.");
  }

  return errors;
}

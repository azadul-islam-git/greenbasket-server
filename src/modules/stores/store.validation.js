export function validateStoreData(data) {
  const errors = [];

  if (!data.name || typeof data.name !== "string" || !data.name.trim()) {
    errors.push("Store name is required.");
  }

  if (
    !data.description ||
    typeof data.description !== "string" ||
    !data.description.trim()
  ) {
    errors.push("Store description is required.");
  }

  if (
    !data.managerId ||
    typeof data.managerId !== "string" ||
    !data.managerId.trim()
  ) {
    errors.push("A valid manager ID is required.");
  }

  if (!data.phone || typeof data.phone !== "string" || !data.phone.trim()) {
    errors.push("Store phone number is required.");
  }

  if (!data.address || typeof data.address !== "object") {
    errors.push("Store address is required.");
  } else {
    if (
      !data.address.street ||
      typeof data.address.street !== "string" ||
      !data.address.street.trim()
    ) {
      errors.push("Store street address is required.");
    }

    if (
      !data.address.city ||
      typeof data.address.city !== "string" ||
      !data.address.city.trim()
    ) {
      errors.push("Store city is required.");
    }

    if (
      !data.address.postalCode ||
      typeof data.address.postalCode !== "string" ||
      !data.address.postalCode.trim()
    ) {
      errors.push("Store postal code is required.");
    }
  }

  if (!data.image || typeof data.image !== "string" || !data.image.trim()) {
    errors.push("Store image is required.");
  }

  return errors;
}

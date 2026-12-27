import { getStoreCollection } from "./store.model.js";

export async function createStore(storeData) {
  const stores = getStoreCollection();

  const store = {
    name: storeData.name.trim(),
    description: storeData.description.trim(),
    managerId: storeData.managerId,
    phone: storeData.phone.trim(),
    address: {
      street: storeData.address.street.trim(),
      city: storeData.address.city.trim(),
      postalCode: storeData.address.postalCode.trim(),
    },
    image: storeData.image,
    status: "active",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await stores.insertOne(store);

  return {
    ...store,
    _id: result.insertedId,
  };
}

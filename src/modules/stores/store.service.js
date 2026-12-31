import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";
import { getStoreCollection } from "./store.model.js";

export async function getStoreManagerById(managerId) {
  const users = getDB().collection("user");

  if (!ObjectId.isValid(managerId)) {
    return null;
  }

  return users.findOne({
    _id: new ObjectId(managerId),
    role: "store_manager",
  });
}

export async function createStore(storeData) {
  const stores = getStoreCollection();

  const store = {
    name: storeData.name.trim(),
    description: storeData.description.trim(),
    managerId: new ObjectId(storeData.managerId),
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

export async function getStoreByManagerId(managerId) {
  const stores = getStoreCollection();

  if (!ObjectId.isValid(managerId)) {
    return null;
  }

  return stores.findOne({
    managerId: new ObjectId(managerId),
  });
}

export async function getPublicStores() {
  const stores = getStoreCollection();

  return stores
    .aggregate([
      {
        $match: {
          status: "active",
        },
      },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "storeId",
          as: "products",
        },
      },
      {
        $project: {
          name: 1,
          description: 1,
          phone: 1,
          address: 1,
          image: 1,
          status: 1,
          createdAt: 1,
          productCount: { $size: "$products" },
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

export async function getAvailableStoreManagers() {
  const db = getDB();

  const users = db.collection("user");
  const stores = getStoreCollection();

  const assignedStores = await stores
    .find({}, { projection: { managerId: 1 } })
    .toArray();

  const assignedManagerIds = assignedStores.map((store) => store.managerId);

  return users
    .find(
      {
        role: "store_manager",
        _id: { $nin: assignedManagerIds },
      },
      {
        projection: {
          name: 1,
          email: 1,
        },
      },
    )
    .sort({ name: 1 })
    .toArray();
}

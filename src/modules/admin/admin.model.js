import { getDB } from "../../config/db.js";

export function getUserCollection() {
  return getDB().collection("user");
}

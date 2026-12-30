import {
  addToWishlist,
  getWishlistByUserId,
  removeFromWishlist,
} from "./wishlist.service.js";

export async function getWishlistController(req, res, next) {
  try {
    const items = await getWishlistByUserId(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Wishlist retrieved successfully.",
      data: items,
    });
  } catch (error) {
    next(error);
  }
}

export async function addToWishlistController(req, res, next) {
  try {
    const result = await addToWishlist(req.user.id, req.params.productId);

    return res.status(201).json({
      success: true,
      message: "Product added to wishlist.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function removeFromWishlistController(req, res, next) {
  try {
    const result = await removeFromWishlist(req.user.id, req.params.productId);

    return res.status(200).json({
      success: true,
      message: result.removed
        ? "Product removed from wishlist."
        : "Product was not in your wishlist.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

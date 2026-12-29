import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";

import { createRemoteJWKSet, jwtVerify } from "jose";

const authUrl = process.env.BETTER_AUTH_URL;

if (!authUrl) {
  throw new Error("BETTER_AUTH_URL is not defined.");
}

const JWKS = createRemoteJWKSet(new URL("/api/auth/jwks", authUrl));

export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: authUrl,
      audience: authUrl,
    });

    if (!payload.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    if (payload.role === "store_manager") {
      const userIds = [payload.sub];

      if (ObjectId.isValid(payload.sub)) {
        userIds.push(new ObjectId(payload.sub));
      }

      const user = await getDB()
        .collection("user")
        .findOne({
          _id: { $in: userIds },
        });

      if (!user) {
        return res.status(401).json({
          success: false,
          message: "User account not found.",
        });
      }

      if (user.isActive === false) {
        return res.status(403).json({
          success: false,
          message:
            "Your account has been deactivated. Please contact the administrator.",
        });
      }
    }

    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
}

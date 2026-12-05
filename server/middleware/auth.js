import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

function unauthorized(res) {
  res.set("WWW-Authenticate", "Bearer");
  return res.status(401).json({ error: "Authentication required" });
}

export function requireAuth(req, res, next) {
  const authHeader = req.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return unauthorized(res);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return unauthorized(res);
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    return next(new Error("JWT_SECRET is missing or shorter than 32 characters"));
  }

  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch {
    return unauthorized(res);
  }

  if (!payload || typeof payload.sub !== "string" || !payload.sub) {
    return unauthorized(res);
  }

  User.findById(payload.sub)
    .then((user) => {
      if (!user) {
        return unauthorized(res);
      }
      req.user = user;
      return next();
    })
    .catch((err) => next(err));
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return unauthorized(res);
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden: insufficient permissions" });
    }
    return next();
  };
}

import jwt from "jsonwebtoken";

const tokenManager = {
  generateAccessToken: (payload, secret, expiresIn = "1h") => {
    return jwt.sign(payload, secret, {
      algorithm: "HS256",
      expiresIn,
      issuer: "api-grab-simulation",
      audience: "grabfood-api",
    });
  },
  verifyAccessToken: (token, secret) => {
    try {
      return jwt.verify(token, secret, {
        algorithms: ["HS256"],
        issuer: "api-grab-simulation",
        audience: "grabfood-api",
      });
    } catch {
      return null;
    }
  },
  generateRefreshToken: (payload, secret, expiresIn) => {
    return jwt.sign(payload, secret, { expiresIn });
  },
  verifyRefreshToken: (token, secret) => {
    try {
      return jwt.verify(token, secret, { algorithms: ["HS256"] });
    } catch {
      return null;
    }
  }
};

export default tokenManager;

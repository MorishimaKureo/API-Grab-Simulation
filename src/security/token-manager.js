import jwt from "jsonwebtoken";

const tokenManager = {
  verifyAccessToken: (token, accessToken) => {
    return Boolean(token && accessToken && token === accessToken);
  },
  generateToken: (payload, secret, expiresIn) => {
    return jwt.sign(payload, secret, { expiresIn });
  },
  generateRefreshToken: (payload, secret, expiresIn) => {
    return jwt.sign(payload, secret, { expiresIn });
  },
  verifyRefreshToken: (token, secret) => {
    try {
      return jwt.verify(token, secret);
    } catch (error) {
      return null;
    }
  }
};

export default tokenManager;
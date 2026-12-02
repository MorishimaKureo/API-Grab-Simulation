import "dotenv/config";
import { randomBytes } from "node:crypto";
import tokenManager from "./token-manager.js";

export const TOKEN_TTL_SECONDS = 3600;
export const OAUTH_SCOPE = process.env.SCOPE || "food.partner_api";

const issuedTokens = new Map();

export function issueAccessToken(clientId, jwtSecret) {
  const token = tokenManager.generateAccessToken(
    {
      sub: clientId,
      jti: randomBytes(16).toString("hex"),
      scope: OAUTH_SCOPE,
    },
    jwtSecret,
    `${TOKEN_TTL_SECONDS}s`
  );
  const expiresAt = Date.now() + TOKEN_TTL_SECONDS * 1000;

  for (const [issuedToken, expiration] of issuedTokens) {
    if (expiration <= Date.now()) issuedTokens.delete(issuedToken);
  }
  issuedTokens.set(token, expiresAt);

  return token;
}

export function isAccessTokenValid(token, jwtSecret) {
  const expiresAt = issuedTokens.get(token);
  if (!expiresAt || expiresAt <= Date.now()) {
    issuedTokens.delete(token);
    return false;
  }

  return Boolean(tokenManager.verifyAccessToken(token, jwtSecret));
}

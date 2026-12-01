import "dotenv/config";
import tokenManager from "./token-manager.js";

const secret = process.env.JWT_SECRET;

if (!secret) {
  console.error("JWT token generation failed: JWT_SECRET is not set in the environment or .env file.");
  process.exit(1);
}

const accessToken = tokenManager.generateAccessToken({ sub: "api-client" }, secret, "1h");
console.log(`Generated access token (valid for 1 hour): ${accessToken}`);

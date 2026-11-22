import { randomBytes } from "node:crypto";

const accessToken = randomBytes(32).toString("base64url");

console.log(`Generated access token: ${accessToken}`);
console.log("Set this value as ACCESS_TOKEN in your .env file.");

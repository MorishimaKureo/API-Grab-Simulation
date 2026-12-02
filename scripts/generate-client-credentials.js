import { randomBytes } from "node:crypto";

const clientId = `grabfood-${randomBytes(16).toString("hex")}`;
const clientSecret = randomBytes(32).toString("base64url");

console.log(`CLIENT_ID=${clientId}`);
console.log(`CLIENT_SECRET=${clientSecret}`);
console.log("");
console.log("Tambahkan nilai ini ke environment server dan client backend, lalu simpan client_secret dengan aman.");

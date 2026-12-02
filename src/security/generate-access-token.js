import "dotenv/config";

const baseUrl = (process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3001}`)
  .replace(/\/+$/, "");

if (!process.env.CLIENT_ID || !process.env.CLIENT_SECRET) {
  console.error("Token request failed: CLIENT_ID and CLIENT_SECRET must be set in the environment or .env file.");
  process.exit(1);
}

const response = await fetch(`${baseUrl}/oauth/token`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    client_id: process.env.CLIENT_ID,
    client_secret: process.env.CLIENT_SECRET,
    grant_type: "client_credentials",
    scope: process.env.SCOPE || "food.partner_api",
  }),
});
const data = await response.json();

if (!response.ok) {
  console.error(`Token request failed (HTTP ${response.status}): ${JSON.stringify(data)}`);
  process.exit(1);
}

console.log(`Bearer ${data.access_token}`);
console.log(`Token expires in ${data.expires_in} seconds.`);

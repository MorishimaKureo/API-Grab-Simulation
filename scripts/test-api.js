import assert from "node:assert/strict";
import "dotenv/config";

let cachedAccessToken;
let accessTokenExpiresAt = 0;
const baseUrl = (process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3001}`)
  .replace(/\/+$/, "");
const scope = process.env.SCOPE || "food.partner_api";

if (!process.env.CLIENT_ID || !process.env.CLIENT_SECRET) {
  console.error("API test failed: CLIENT_ID and CLIENT_SECRET must be set in the environment or .env file.");
  process.exit(1);
}

async function getAccessToken() {
  if (cachedAccessToken && accessTokenExpiresAt > Date.now()) {
    return `Bearer ${cachedAccessToken}`;
  }

  const response = await fetch(`${baseUrl}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.CLIENT_ID,
      client_secret: process.env.CLIENT_SECRET,
      grant_type: "client_credentials",
      scope,
    }),
  });
  const data = await response.json();
  assert.equal(
    response.status,
    200,
    `Obtain access token: expected HTTP 200, received ${response.status}: ${JSON.stringify(data)}`
  );
  assert.equal(data.token_type, "Bearer");
  assert.equal(data.expires_in, 3600);
  assert.ok(data.access_token);

  cachedAccessToken = data.access_token;
  accessTokenExpiresAt = Date.now() + Math.max(0, data.expires_in - 30) * 1000;
  return `Bearer ${cachedAccessToken}`;
}

async function request(path, { authorized = true, ...options } = {}) {
  const headers = new Headers(options.headers);

  if (authorized) {
    headers.set("Authorization", await getAccessToken());
  }

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });
  const text = await response.text();
  let data = text;

  try {
    data = JSON.parse(text);
  } catch {
    // Keep non-JSON responses, such as the health check, as text.
  }

  return { response, data };
}

async function check(label, path, options, expectedStatus, validate) {
  const { response, data } = await request(path, options);
  assert.equal(
    response.status,
    expectedStatus,
    `${label}: expected HTTP ${expectedStatus}, received ${response.status}: ${JSON.stringify(data)}`
  );
  validate?.(data);
  console.log(`PASS ${label}`);
  return data;
}

async function run() {
  await check("Reject invalid client credentials", "/oauth/token", {
    authorized: false,
    method: "POST",
    body: JSON.stringify({
      client_id: "invalid-client",
      client_secret: "invalid-secret",
      grant_type: "client_credentials",
      scope,
    }),
  }, 401, (data) => {
    assert.equal(data.error, "invalid_client");
  });

  await check("Reject unsupported grant type", "/oauth/token", {
    authorized: false,
    method: "POST",
    body: JSON.stringify({
      client_id: process.env.CLIENT_ID,
      client_secret: process.env.CLIENT_SECRET,
      grant_type: "password",
      scope,
    }),
  }, 400, (data) => {
    assert.equal(data.error, "unsupported_grant_type");
  });

  await check("Reject invalid scope", "/oauth/token", {
    authorized: false,
    method: "POST",
    body: JSON.stringify({
      client_id: process.env.CLIENT_ID,
      client_secret: process.env.CLIENT_SECRET,
      grant_type: "client_credentials",
      scope: "invalid.scope",
    }),
  }, 400, (data) => {
    assert.equal(data.error, "invalid_scope");
  });

  await check("Keep legacy token route", "/auth/token", {
    authorized: false,
    method: "POST",
    body: JSON.stringify({
      client_id: process.env.CLIENT_ID,
      client_secret: process.env.CLIENT_SECRET,
      grant_type: "client_credentials",
      scope,
    }),
  }, 200, (data) => {
    assert.equal(data.token_type, "Bearer");
    assert.equal(data.expires_in, 3600);
    assert.ok(data.access_token);
  });

  await getAccessToken();
  console.log("PASS Obtain access token");

  await check("Public health check", "/", { authorized: false }, 200);
  await check("Reject missing authorization", "/grabfood/menu", { authorized: false }, 401);
  await check("Reject unknown access token", "/grabfood/menu", {
    authorized: false,
    headers: { Authorization: "Bearer unknown-token" },
  }, 401);
  await check("Reject malformed authorization", "/grabfood/menu", {
    authorized: false,
    headers: { Authorization: "Basic invalid-token" },
  }, 401);

  const menu = await check("Read menu", "/grabfood/menu", undefined, 200, (data) => {
    assert.equal(data.success, true);
    assert.ok(Array.isArray(data.data) && data.data.length > 0, "menu data should not be empty");
  });
  assert.equal(menu.platform, "GrabFood");

  await check("Read orders", "/grabfood/orders", undefined, 200, (data) => {
    assert.equal(data.more, false);
    assert.ok(Array.isArray(data.orders), "orders should be an array");
  });

  const generated = await check(
    "Generate an order",
    "/grabfood/orders/random",
    { method: "POST", body: JSON.stringify({ count: 1 }) },
    201,
    (data) => {
      assert.equal(data.generatedCount, 1);
      assert.equal(data.orders.length, 1);
      assert.ok(data.orders[0].orderID, "generated order should have an orderID");
    }
  );

  const orderId = generated.orders[0].orderID;
  await check(`Read order ${orderId}`, `/grabfood/orders/${encodeURIComponent(orderId)}`, undefined, 200, (data) => {
    assert.equal(data.orderID, orderId);
  });

  await check(
    "Update order status",
    `/grabfood/orders/${encodeURIComponent(orderId)}/status`,
    { method: "PATCH", body: JSON.stringify({ orderState: "PROCESSING" }) },
    200,
    (data) => {
      assert.equal(data.success, true);
      assert.equal(data.order.orderState, "PROCESSING");
    }
  );

  await check("Reject invalid order status", `/grabfood/orders/${encodeURIComponent(orderId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ orderState: "INVALID_STATUS" }),
  }, 400);

  console.log("All API checks passed.");
}

run().catch((error) => {
  console.error(`API test failed: ${error.message}`);
  process.exitCode = 1;
});

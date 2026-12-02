// src/server.js
import express from "express";
import "dotenv/config";
import { timingSafeEqual } from "node:crypto";
import { MENU_TABUH_NGOPI } from "./data/menu.js";
import { dummyGrabOrders, buatPesananGrabResmi } from "./data/orders.js";
import { isAccessTokenValid, issueAccessToken, OAUTH_SCOPE, TOKEN_TTL_SECONDS } from "./security/oauth.js";
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware agar Express bisa membaca data JSON
app.use(express.json());

const safeEqual = (provided, configured) => {
  if (typeof provided !== "string" || typeof configured !== "string") return false;
  const providedBuffer = Buffer.from(provided);
  const configuredBuffer = Buffer.from(configured);
  return providedBuffer.length === configuredBuffer.length &&
    timingSafeEqual(providedBuffer, configuredBuffer);
};

app.post(["/auth/token", "/oauth/token"], (req, res) => {
  const { JWT_SECRET: jwtSecret, CLIENT_ID: clientId, CLIENT_SECRET: clientSecret } = process.env;
  if (!jwtSecret || !clientId || !clientSecret) {
    return res.status(500).json({ error: "server_error", error_description: "Konfigurasi autentikasi OAuth belum lengkap." });
  }

  const {
    client_id: providedId,
    client_secret: providedSecret,
    grant_type: grantType,
    scope,
  } = req.body || {};
  if (!safeEqual(providedId, clientId) || !safeEqual(providedSecret, clientSecret)) {
    return res.status(401).json({
      error: "invalid_client",
      error_description: "Client credentials tidak valid.",
    });
  }

  if (grantType !== "client_credentials") {
    return res.status(400).json({
      error: "unsupported_grant_type",
      error_description: "grant_type harus bernilai client_credentials.",
    });
  }

  if (scope !== OAUTH_SCOPE) {
    return res.status(400).json({
      error: "invalid_scope",
      error_description: `scope harus bernilai ${OAUTH_SCOPE}.`,
    });
  }

  return res.status(200).json({
    access_token: issueAccessToken(clientId, jwtSecret),
    token_type: "Bearer",
    expires_in: TOKEN_TTL_SECONDS,
  });
});

const requireAuthorization = (req, res, next) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return res.status(500).json({
      error: "server_error",
      error_description: "JWT_SECRET wajib dikonfigurasi di environment.",
    });
  }

  const authorization = req.get("authorization") || "";
  const [scheme, token, ...extraParts] = authorization.trim().split(/\s+/);

  if (
    scheme?.toLowerCase() !== "bearer" ||
    !token ||
    extraParts.length > 0 ||
    !isAccessTokenValid(token, jwtSecret)
  ) {
    return res.status(401).json({
      error: "invalid_token",
      error_description: "Bearer access token tidak ada, tidak valid, atau kedaluwarsa.",
    });
  }

  return next();
};

app.use("/grabfood", requireAuthorization);

// Tes rute utama
app.get("/", (req, res) => {
  res.send("Simulator Resmi GrabFood Partner API - Warkop Tabuh Ngopi aktif!");
});

// ==========================================
// 1. ENDPOINT DAFTAR MENU MINUMAN WARKOP
// ==========================================
app.get("/grabfood/menu", (req, res) => {
  return res.status(200).json({
    success: true,
    platform: "GrabFood",
    merchantID: "TABUH-NGOPI-001",
    totalMenu: MENU_TABUH_NGOPI.length,
    data: MENU_TABUH_NGOPI,
  });
});

// ==========================================
// 2. ENDPOINT SIMULASI PESANAN ACAK BARU (RANDOM)
// ==========================================

// Akses link ini di browser untuk memicu pesanan baru otomatis!
// Setiap kali di-refresh, 1 pesanan acak baru resmi GrabFood akan masuk ke antrean
app.get("/grabfood/orders/simulate-new", (req, res) => {
  const pesananBaru = buatPesananGrabResmi("ACCEPTED");
  dummyGrabOrders.unshift(pesananBaru); // Masukkan ke urutan paling atas

  return res.status(201).json({
    success: true,
    message: `Notifikasi Grab: Pesanan baru dari ${pesananBaru.receiver.name} masuk!`,
    orderBaru: pesananBaru,
    totalAntreanSaatIni: dummyGrabOrders.length,
  });
});

// Endpoint POST resmi untuk generator pesanan acak (untuk Backend/Postman)
app.post("/grabfood/orders/random", (req, res) => {
  const { count = 1 } = req.body;
  const ordersBaru = [];

  for (let i = 0; i < count; i++) {
    const pesanan = buatPesananGrabResmi("ACCEPTED");
    dummyGrabOrders.unshift(pesanan);
    ordersBaru.push(pesanan);
  }

  return res.status(201).json({
    more: false,
    generatedCount: ordersBaru.length,
    orders: ordersBaru,
  });
});

// ==========================================
// 3. ENDPOINT UTAMA ORDERS (SESUAI SCHEMA RESMI GRAB)
// ==========================================

// GET /grabfood/orders -> Menghasilkan struktur { more: false, orders: [...] } persis Grab resmi!
app.get("/grabfood/orders", (req, res) => {
  const { state, status } = req.query;
  const targetState = state || status;

  // Filter berdasarkan orderState (contoh: ?state=ACCEPTED)
  if (targetState) {
    const hasilFilter = dummyGrabOrders.filter(
      (order) => order.orderState.toLowerCase() === targetState.toLowerCase()
    );
    return res.status(200).json({
      more: false,
      orders: hasilFilter,
    });
  }

  // Respon standar resmi GrabFood
  return res.status(200).json({
    more: false,
    orders: dummyGrabOrders,
  });
});

// GET /grabfood/orders/:id -> Ambil detail 1 pesanan berdasarkan orderID atau shortOrderNumber
app.get("/grabfood/orders/:id", (req, res) => {
  const { id } = req.params;
  const pesanan = dummyGrabOrders.find(
    (order) => order.orderID === id || order.shortOrderNumber === id
  );

  if (!pesanan) {
    return res.status(404).json({
      code: 404,
      message: `Order dengan ID ${id} tidak ditemukan di sistem GrabFood!`,
    });
  }

  return res.status(200).json(pesanan);
});

// PATCH /grabfood/orders/:id/status -> Mengubah orderState
app.patch("/grabfood/orders/:id/status", (req, res) => {
  const { id } = req.params;
  const { orderState, status } = req.body;
  const newState = (orderState || status || "").toUpperCase();

  const validStates = [
    "ACCEPTED",
    "ALLOCATING",
    "PROCESSING",
    "READY_FOR_COLLECTION",
    "DELIVERED",
    "CANCELLED",
  ];

  if (!newState || !validStates.includes(newState)) {
    return res.status(400).json({
      message: `orderState tidak valid! Pilihan resmi Grab: ${validStates.join(", ")}`,
    });
  }

  const index = dummyGrabOrders.findIndex(
    (order) => order.orderID === id || order.shortOrderNumber === id
  );

  if (index === -1) {
    return res.status(404).json({
      message: `Order ${id} tidak ditemukan!`,
    });
  }

  dummyGrabOrders[index].orderState = newState;

  return res.status(200).json({
    success: true,
    message: `Status pesanan ${id} berhasil diubah jadi ${newState}`,
    order: dummyGrabOrders[index],
  });
});

// Menyalakan Server
app.listen(PORT, () => {
  console.log(`[GRABFOOD PARTNER SIMULATOR] Berjalan di http://localhost:${PORT}`);
});

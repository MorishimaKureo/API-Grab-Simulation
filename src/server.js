// src/server.js
import express from "express";
import env from "dotenv";
import { MENU_TABUH_NGOPI } from "./data/menu.js";
import { dummyGrabOrders, buatPesananGrabResmi } from "./data/orders.js";
import tokenManager from "./security/token-manager.js";
const app = express();
const PORT = process.env.PORT || 3001;
env.config();

// Middleware agar Express bisa membaca data JSON
app.use(express.json());

const requireAuthorization = (req, res, next) => {
  const accessToken = process.env.ACCESS_TOKEN;

  if (!accessToken) {
    return res.status(500).json({
      message: "ACCESS_TOKEN belum dikonfigurasi di environment.",
    });
  }

  const authorization = req.get("authorization") || "";
  const [scheme, token, ...extraParts] = authorization.trim().split(/\s+/);

  if (
    scheme?.toLowerCase() !== "bearer" ||
    !token ||
    extraParts.length > 0 ||
    !tokenManager.verifyAccessToken(token, accessToken)
  ) {
    return res.status(401).json({
      code: 401,
      message: "Unauthorized. Gunakan Authorization: Bearer <access_token>.",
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

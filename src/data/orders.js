// src/data/orders.js
import { MENU_TABUH_NGOPI } from "./menu.js";

// 1. DAFTAR 15 NAMA PELANGGAN SIMULASI
// 6 Anggota Tim Capstone Asah 2026 (A26-CS230) + 9 Pelanggan Umum
export const DAFTAR_NAMA_PELANGGAN = [
  "Jhonsen Franssisco",
  "Ilham Nursamsi",
  "Neva Aldora Dwi Ariesta",
  "I Made Tara Bujawan",
  "Syahril Gufron",
  "Muhammad Nabil Al Faqih",
  "Budi Santoso",
  "Siti Rahma",
  "Rian Pratama",
  "Dewi Lestari",
  "Ahmad Fauzi",
  "Kevin Sanjaya",
  "Nadia Putri",
  "Dimas Anggara",
  "Indah Kusuma"
];

// 2. DAFTAR SPESIFIKASI RASA LENGKAP (Khas Pesanan Warkop di GrabFood)
const PILIHAN_SPESIFIKASI = [
  "Normal sugar, normal ice",
  "Less sugar (50%), normal ice",
  "Less sugar (25%), extra ice",
  "No sugar, normal ice",
  "Extra sweet, less ice",
  "Hot / Hangat (tanpa es)",
  "Less ice, normal sugar",
  "Extra shot espresso, normal ice"
];

const PILIHAN_METODE_BAYAR = ["CASH", "OVO", "GOPAY", "SHOPEEPAY"];

// 3. FUNGSI PEMBANTU: Hitung Subtotal dan Total Otomatis
export const hitungTotal = (items, diskon = 0, ongkir = 10000) => {
  const subtotal = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const total = subtotal + ongkir - diskon;
  return { subtotal, total: total > 0 ? total : 0 };
};

// 4. GENERATOR CERDAS: MENGHASILKAN BANYAK ITEM, BANYAK ORDER & SPESIFIKASI
export const buatPesananGrabResmi = (customState = "ACCEPTED", customName = null) => {
  // Pilih nama pembeli (bisa acak dari 15 nama atau ditentukan)
  const namaCustomer = customName || DAFTAR_NAMA_PELANGGAN[Math.floor(Math.random() * DAFTAR_NAMA_PELANGGAN.length)];
  const nomorHp = `62812${Math.floor(10000000 + Math.random() * 90000000)}`;

  // Buat ID unik standar Grab
  const idAcak = Math.floor(100 + Math.random() * 900);
  const shortOrderNumber = `GF-${idAcak}`;
  const orderID = `GRAB-${Date.now().toString().slice(-6)}-${idAcak}`;

  // BANYAK ITEM: Pelanggan bisa membeli 1 sampai 3 menu minuman berbeda sekaligus!
  const roll = Math.random();
  const jumlahMenuDibeli = roll < 0.3 ? 1 : (roll < 0.75 ? 2 : 3); // 30% beli 1 menu, 45% beli 2 menu, 25% borong 3 menu

  const daftarMenuTersedia = [...MENU_TABUH_NGOPI];
  const items = [];
  let subtotal = 0;

  for (let i = 0; i < jumlahMenuDibeli; i++) {
    const randomIndex = Math.floor(Math.random() * daftarMenuTersedia.length);
    const menu = daftarMenuTersedia.splice(randomIndex, 1)[0];
    const qty = Math.floor(Math.random() * 2) + 1; // 1 sampai 2 cup per menu
    const specs = PILIHAN_SPESIFIKASI[Math.floor(Math.random() * PILIHAN_SPESIFIKASI.length)];

    subtotal += (menu.price * qty);

    items.push({
      id: `item-${i + 1}`,
      grabItemID: `IDGFSTI-${menu.id}-${Date.now().toString().slice(-4)}`,
      name: menu.name,
      quantity: qty,
      price: menu.price,
      tax: 0,
      specifications: specs, // SPESIFIKASI RASA RESMI GRAB
      outOfStockInstruction: {
        title: "Batalkan item jika habis",
        instructionType: "CANCEL_ITEM"
      },
      modifiers: []
    });
  }

  const deliveryFee = 10000;
  const promo = Math.random() > 0.5 ? 5000 : 0; // 50% dapat voucher diskon warkop
  const total = subtotal + deliveryFee - promo;
  const now = new Date();

  return {
    orderID: orderID,
    shortOrderNumber: shortOrderNumber,
    merchantID: "TABUH-NGOPI-001",
    partnerMerchantID: "PARTNER-TN-01",
    paymentType: PILIHAN_METODE_BAYAR[Math.floor(Math.random() * PILIHAN_METODE_BAYAR.length)],
    cutlery: false,
    orderTime: now.toISOString(),
    submitTime: new Date(now.getTime() + 1000 * 60 * 2).toISOString(),
    orderState: customState, // ACCEPTED | PROCESSING | READY_FOR_COLLECTION | DELIVERED | CANCELLED
    currency: {
      code: "IDR",
      symbol: "Rp",
      exponent: 0
    },
    featureFlags: {
      orderAcceptedType: "AUTO",
      orderType: "DeliveredByGrab",
      isMexEditOrder: false
    },
    items: items, // ARRAY BANYAK ITEM LENGKAP DENGAN SPESIFIKASI
    price: {
      subtotal: subtotal,
      tax: 0,
      deliveryFee: deliveryFee,
      merchantFundPromo: promo,
      eaterPayment: total,
      total: total
    },
    receiver: {
      name: namaCustomer,
      phones: nomorHp,
      address: {
        deliveryInstruction: "Tolong titip di pos satpam atau meja depan ya",
        address: "Jl. Sukajadi No. 45, Bandung"
      }
    }
  };
};

// 5. BANYAK ORDER: MODAL AWAL LANGSUNG 6 PESANAN DENGAN VARIASI STATUS REALISTIS
export let dummyGrabOrders = [
  buatPesananGrabResmi("ACCEPTED", "Ilham Nursamsi"),             // Pesanan baru 1 (Ilham)
  buatPesananGrabResmi("ACCEPTED", "Neva Aldora Dwi Ariesta"),     // Pesanan baru 2 (Neva)
  buatPesananGrabResmi("PROCESSING", "Jhonsen Franssisco"),       // Sedang diseduh barista (Jhonsen)
  buatPesananGrabResmi("PROCESSING", "I Made Tara Bujawan"),       // Sedang diseduh barista (Tara)
  buatPesananGrabResmi("READY_FOR_COLLECTION", "Syahril Gufron"), // Siap dijemput driver (Syahril)
  buatPesananGrabResmi("DELIVERED", "Muhammad Nabil Al Faqih")     // Selesai diantar (Nabil)
];

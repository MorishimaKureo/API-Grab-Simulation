# GrabFood API Simulation

API simulasi GrabFood Partner untuk menu dan pengelolaan pesanan. Data pesanan disimpan sementara di memori, sehingga akan kembali ke data awal saat server dimulai ulang.

## Persiapan

Pastikan Node.js dan npm sudah terpasang, lalu install dependency:

```bash
npm install
```

Buat `.env` dari `.env.example` jika file tersebut belum ada. Perintah `cp -n` tidak menimpa `.env` yang sudah ada. Ganti semua nilai contoh dengan nilai unik yang kuat. `JWT_SECRET` menandatangani JWT; `CLIENT_ID` dan `CLIENT_SECRET` mengautentikasi client; `SCOPE` menentukan scope yang diterima dan default-nya `food.partner_api`. Jangan bagikan atau commit `.env`.

```bash
cp -n .env.example .env
```

Generate pasangan kredensial baru dengan:

```bash
npm run generate-credentials
```

Salin nilai `CLIENT_ID` dan `CLIENT_SECRET` yang dicetak ke environment server dan client backend. Rotasi pasangan ini akan membuat pasangan lama tidak dapat meminta token lagi. Jangan masukkan `CLIENT_SECRET` ke frontend publik atau repository.

Jalankan server. Client meminta OAuth access token lewat `POST /oauth/token`; token berlaku selama 1 jam.

## Menjalankan server

```bash
npm start
```

Server berjalan di `http://localhost:3001` secara default. Port dapat diubah dengan mengatur variabel `PORT` di `.env`.

## Menjalankan test API

Jalankan server di satu terminal:

```bash
npm start
```

Di terminal lain, jalankan script pengujian:

```bash
npm run test:api
```

Script meminta dan menyimpan access token sementara di memori menggunakan `CLIENT_ID`, `CLIENT_SECRET`, dan `SCOPE` dari `.env`, lalu menguji validasi OAuth, authorization, menu, serta alur pembuatan, pembacaan, dan perubahan status pesanan. Untuk server di alamat lain, atur `API_BASE_URL`, misalnya:

```bash
API_BASE_URL=http://localhost:3001 npm run test:api
```

Test membuat satu pesanan simulasi dan mengubah statusnya menjadi `PROCESSING`. Pesanan disimpan di memori dan tidak mengubah data permanen.

## Autentikasi client

Minta token dengan mengirim kredensial client ke endpoint publik berikut (`POST /auth/token` tetap tersedia sebagai alias):

```bash
curl -X POST http://localhost:3001/oauth/token \
  -H "Content-Type: application/json" \
  -d '{"client_id":"<CLIENT_ID>","client_secret":"<CLIENT_SECRET>","grant_type":"client_credentials","scope":"food.partner_api"}'
```

Respons OAuth berisi `access_token`, `token_type: "Bearer"`, dan `expires_in: 3600`. Kredensial client harus disimpan dengan aman di backend; jangan menaruhnya di frontend publik atau aplikasi mobile yang didistribusikan, karena secret di sana dapat diekstrak.

Untuk meminta token dari client backend menggunakan kredensial pada `.env`, jalankan:

```bash
npm run generate-token
```

Perintah tersebut meminta token dari server lokal (atau `API_BASE_URL` jika disetel) dan mencetak header `Bearer` untuk dipakai pada request API.

## Authorization

Semua endpoint `/grabfood` membutuhkan access token. Kirim token di header:

```http
Authorization: Bearer <ACCESS_TOKEN>
```

Contoh:

```bash
curl -H "Authorization: Bearer <ACCESS_TOKEN>" \
  http://localhost:3001/grabfood/menu
```

Endpoint `GET /` dan `POST /oauth/token` tidak membutuhkan access token. Kredensial client salah menghasilkan `401 invalid_client`; grant type atau scope yang salah menghasilkan error OAuth `400`. Token tidak dikenal atau kedaluwarsa menghasilkan `401 invalid_token`. Token JWT ditandatangani dengan HS256 dan memiliki issuer serta audience simulator.

## Daftar endpoint

Semua endpoint di bawah ini membutuhkan header authorization, kecuali `GET /`.

| Method | Path | Keterangan |
| --- | --- | --- |
| `GET` | `/` | Health check server (publik). |
| `POST` | `/oauth/token` | Menukar client credentials dengan OAuth access token. `/auth/token` tersedia sebagai alias. |
| `GET` | `/grabfood/menu` | Mengambil daftar menu. |
| `GET` | `/grabfood/orders` | Mengambil semua pesanan. |
| `GET` | `/grabfood/orders?state=ACCEPTED` | Mengambil pesanan berdasarkan status. Parameter `status` juga dapat digunakan. |
| `GET` | `/grabfood/orders/:id` | Mengambil detail pesanan berdasarkan `orderID` atau `shortOrderNumber`. |
| `GET` | `/grabfood/orders/simulate-new` | Membuat satu pesanan simulasi baru. |
| `POST` | `/grabfood/orders/random` | Membuat satu atau beberapa pesanan simulasi. |
| `PATCH` | `/grabfood/orders/:id/status` | Mengubah status pesanan. |

### Membuat pesanan simulasi

`count` bersifat opsional dan default-nya `1`:

```bash
curl -X POST http://localhost:3001/grabfood/orders/random \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"count": 2}'
```

### Mengubah status pesanan

Gunakan `orderState` atau `status`. Status yang didukung: `ACCEPTED`, `ALLOCATING`, `PROCESSING`, `READY_FOR_COLLECTION`, `DELIVERED`, dan `CANCELLED`.

```bash
curl -X PATCH http://localhost:3001/grabfood/orders/<ORDER_ID>/status \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"orderState": "PROCESSING"}'
```

## Respons error umum

- `401`: access token tidak ada atau tidak valid.
- `400`: status pesanan tidak valid.
- `404`: pesanan tidak ditemukan.
- `500`: konfigurasi autentikasi belum lengkap.

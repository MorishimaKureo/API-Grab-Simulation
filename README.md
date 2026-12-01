# GrabFood API Simulation

API simulasi GrabFood Partner untuk menu dan pengelolaan pesanan. Data pesanan disimpan sementara di memori, sehingga akan kembali ke data awal saat server dimulai ulang.

## Persiapan

Pastikan Node.js dan npm sudah terpasang, lalu install dependency:

```bash
npm install
```

Buat `.env` dari `.env.example` jika file tersebut belum ada. Perintah `cp -n` tidak menimpa `.env` yang sudah ada. Ganti semua nilai contoh dengan nilai unik yang kuat. `JWT_SECRET` menandatangani JWT; `CLIENT_ID` dan `CLIENT_SECRET` mengautentikasi client ke endpoint token; `API_KEY` menjadi lapisan autentikasi kedua pada endpoint `/grabfood`. Jangan bagikan atau commit `.env`.

```bash
cp -n .env.example .env
```

Jalankan server. Client meminta JWT lewat `POST /auth/token`; token berlaku selama 1 jam.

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

Script meminta JWT menggunakan `CLIENT_ID` dan `CLIENT_SECRET` dari `.env`, lalu menguji health check, authorization, menu, serta alur pembuatan, pembacaan, dan perubahan status pesanan. Untuk server di alamat lain, atur `API_BASE_URL`, misalnya:

```bash
API_BASE_URL=http://localhost:3001 npm run test:api
```

Test membuat satu pesanan simulasi dan mengubah statusnya menjadi `PROCESSING`. Pesanan disimpan di memori dan tidak mengubah data permanen.

## Autentikasi client

Minta token dengan mengirim kredensial client ke endpoint publik berikut:

```bash
curl -X POST http://localhost:3001/auth/token \
  -H "Content-Type: application/json" \
  -d '{"client_id":"<CLIENT_ID>","client_secret":"<CLIENT_SECRET>"}'
```

Respons berisi `access_token`, `token_type: "Bearer"`, `expires_in: 3600`, dan `api_key`. Simpan kredensial client dengan aman di aplikasi client; jangan pernah menaruhnya di kode frontend publik atau aplikasi mobile yang didistribusikan, karena secret di sana dapat diekstrak. Untuk client publik seperti itu, token perlu diminta oleh backend milik aplikasi.

## Authorization

Semua endpoint `/grabfood` membutuhkan JWT dan API key. Kirim keduanya di header:

```http
Authorization: Bearer <ACCESS_TOKEN>
x-api-key: <API_KEY>
```

Contoh:

```bash
curl -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "x-api-key: <API_KEY>" \
  http://localhost:3001/grabfood/menu
```

Endpoint `GET /` dan `POST /auth/token` tidak membutuhkan JWT/API key. Kredensial client salah, JWT tidak valid, atau API key tidak cocok menghasilkan `401 Unauthorized`. Jika konfigurasi autentikasi belum lengkap, endpoint terkait mengembalikan `500`. JWT ditandatangani dengan HS256, berlaku satu jam, dan harus memiliki issuer serta audience yang sesuai.

## Daftar endpoint

Semua endpoint di bawah ini membutuhkan header authorization, kecuali `GET /`.

| Method | Path | Keterangan |
| --- | --- | --- |
| `GET` | `/` | Health check server (publik). |
| `POST` | `/auth/token` | Menukar client credentials dengan JWT dan API key. |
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
  -H "x-api-key: <API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"count": 2}'
```

### Mengubah status pesanan

Gunakan `orderState` atau `status`. Status yang didukung: `ACCEPTED`, `ALLOCATING`, `PROCESSING`, `READY_FOR_COLLECTION`, `DELIVERED`, dan `CANCELLED`.

```bash
curl -X PATCH http://localhost:3001/grabfood/orders/<ORDER_ID>/status \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "x-api-key: <API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"orderState": "PROCESSING"}'
```

## Respons error umum

- `401`: access token tidak ada atau tidak valid.
- `400`: status pesanan tidak valid.
- `404`: pesanan tidak ditemukan.
- `500`: konfigurasi autentikasi belum lengkap.

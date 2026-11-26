# GrabFood API Simulation

API simulasi GrabFood Partner untuk menu dan pengelolaan pesanan. Data pesanan disimpan sementara di memori, sehingga akan kembali ke data awal saat server dimulai ulang.

## Persiapan

Pastikan Node.js dan npm sudah terpasang, lalu install dependency:

```bash
npm install
```

Buat `.env` dari `.env.example` jika file tersebut belum ada. Perintah `cp -n` tidak menimpa `.env` yang sudah ada. Setelah itu, buat access token:

```bash
cp -n .env.example .env
npm run generate-token
```

Salin token yang dicetak oleh perintah tersebut ke variabel `ACCESS_TOKEN` di `.env`:

```dotenv
ACCESS_TOKEN=<token-yang-dihasilkan>
```

Jangan membagikan atau meng-commit file `.env`. Jika membuat token baru, ganti nilai `ACCESS_TOKEN` dan mulai ulang server. Token yang sebelumnya dipakai tidak akan berlaku lagi.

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

Script menggunakan `ACCESS_TOKEN` dari `.env` dan menguji health check, authorization, menu, serta alur pembuatan, pembacaan, dan perubahan status pesanan. Untuk server di alamat lain, atur `API_BASE_URL`, misalnya:

```bash
API_BASE_URL=http://localhost:3001 npm run test:api
```

Test membuat satu pesanan simulasi dan mengubah statusnya menjadi `PROCESSING`. Pesanan disimpan di memori dan tidak mengubah data permanen.

## Authorization

Semua endpoint `/grabfood` membutuhkan access token. Kirimkan token di header:

```http
Authorization: Bearer <ACCESS_TOKEN>
```

Contoh:

```bash
curl -H "Authorization: Bearer <ACCESS_TOKEN>" \
  http://localhost:3001/grabfood/menu
```

Endpoint `GET /` adalah health check dan tidak membutuhkan token. Token yang tidak ada atau tidak cocok menghasilkan respons `401 Unauthorized`. Jika `ACCESS_TOKEN` belum dikonfigurasi, endpoint `/grabfood` mengembalikan `500`.

## Daftar endpoint

Semua endpoint di bawah ini membutuhkan header authorization, kecuali `GET /`.

| Method | Path | Keterangan |
| --- | --- | --- |
| `GET` | `/` | Health check server (publik). |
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
- `500`: `ACCESS_TOKEN` belum dikonfigurasi.

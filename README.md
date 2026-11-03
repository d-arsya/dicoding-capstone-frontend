# Banyu Bening Resto Frontend

Frontend React, Vite, dan TanStack Router untuk Banyu Bening Resto. Halaman awal hanya memeriksa integrasi API dan database; fitur bisnis belum ditentukan.

## Menjalankan lokal

Gunakan Node.js 24 dan pnpm. Salin `.env.example` menjadi `.env.local`. `VITE_API_BASE_URL` adalah origin backend tanpa `/api/v1`, misalnya `http://localhost:4050`. Jalankan backend lebih dulu dengan PostgreSQL development yang sudah dikonfigurasi.

```bash
pnpm install
pnpm dev
```

Frontend berjalan di `http://localhost:5173`; backend di `http://localhost:4050`. Pastikan origin frontend tercantum dalam `CORS_ORIGINS` backend. Untuk build yang di-deploy, tetapkan `VITE_API_BASE_URL` pada environment build frontend.

## Kontrak API

Backend menyediakan `GET /openapi.json` dari anotasi Swagger, sedangkan `/docs` menampilkan dokumen melalui Scalar. Saat backend hidup, perbarui tipe TypeScript dengan:

```bash
pnpm api:types
```

File `src/lib/api/openapi.generated.ts` dihasilkan otomatis. Kode Axios tetap ditulis manual di `src/lib/api/` dengan tipe dari file tersebut. Perbarui tipe setelah kontrak backend berubah. Halaman status memanggil `GET /api/v1/health` dan menampilkan proses memuat, tersedia, gagal, serta aksi coba lagi.

Respons API memakai bentuk `{ success, data, meta, error }`. Modul health mengekstrak `data` dari respons bertipe OpenAPI; Axios tetap menangani status HTTP non-2xx sebagai error.

## Struktur

- `src/routes/`: halaman dan routing berbasis file TanStack Router.
- `src/features/system-status/`: UI dan query health check.
- `src/components/ui/`: komponen shadcn/ui Base UI, Nova, neutral yang dipakai halaman.
- `src/lib/api/`: Axios, panggilan API, dan tipe OpenAPI.
- `src/lib/query/`: konfigurasi TanStack Query.

## Pemeriksaan

```bash
pnpm lint
pnpm typecheck
pnpm build
```

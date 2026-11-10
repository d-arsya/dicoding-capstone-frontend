# Banyu Bening Resto Frontend

Frontend React, Vite, dan TanStack Router untuk Banyu Bening Resto. Selama fase foundation, route `/` menampilkan katalog komponen yang menerjemahkan design system Pencil ke theme dan komponen React bertipe.

## Menjalankan lokal

Gunakan Node.js 24 dan pnpm.

```bash
pnpm install
pnpm dev
```

Frontend berjalan di `http://localhost:5173`. Katalog dapat dibuka tanpa backend karena seluruh data demo bersifat sintetis dan presentational. Untuk feature yang membutuhkan API, salin `.env.example` menjadi `.env.local`; `VITE_API_BASE_URL` adalah origin backend tanpa `/api/v1`, misalnya `http://localhost:4050`.

## Prototype mock mode

Prototype menggunakan Mock Service Worker (MSW) pada network boundary ketika `VITE_DATA_MODE=mock`. Konfigurasi tersedia melalui `VITE_MOCK_SCENARIO` dan `VITE_MOCK_LATENCY_MS`. Worker berada di `public/mockServiceWorker.js`; request yang belum memiliki handler akan bypass ke API sehingga catalog tetap dapat berjalan tanpa backend.

Tambahkan handler domain hanya setelah operation/path tersedia di OpenAPI backend. Gunakan tipe dari `src/lib/api/openapi.generated.ts`, envelope API yang sama, dan fixture deterministic. Saat backend siap, gunakan `VITE_DATA_MODE=api`; frontend tidak melakukan fallback otomatis dari error API ke mock.

Standard folder, state ownership, i18n, dan mock-first workflow dijelaskan di [`docs/frontend-code-standard.md`](docs/frontend-code-standard.md).

## Katalog komponen

Katalog `/` dibagi menjadi Foundations, Primitives, Product/POS, Payment & Discount, Operational States, dan registry coverage. Katalog memakai Bahasa Indonesia, light theme, Lexend Variable, serta fixed Unsplash URLs untuk ilustrasi. Gambar tersebut bukan aset asli Banyu Bening.

Registry di `src/features/component-catalog/component-registry.ts` memetakan tepat 106 reusable node Pencil. Variasi sejenis dikonsolidasikan melalui props React; tiga node logo dicatat sebagai intentional exclusion karena logo tidak ditampilkan pada scope ini.

Composite payment dan operational bersifat presentational. Komponen tersebut tidak memanggil API, menghitung total, memvalidasi nominal, atau menetapkan transisi status bisnis.

## Kontrak API

Backend menyediakan `GET /openapi.json` dari anotasi Swagger, sedangkan `/docs` menampilkan dokumen melalui Scalar. Saat backend hidup, perbarui tipe TypeScript dengan:

```bash
pnpm api:types
```

File `src/lib/api/openapi.generated.ts` dihasilkan otomatis. Kode Axios tetap ditulis manual di `src/lib/api/` dengan tipe dari file tersebut. Perbarui tipe setelah kontrak backend berubah.

Respons API memakai bentuk `{ success, data, meta, error }`. Axios tetap menangani status HTTP non-2xx sebagai error. Jangan melakukan request langsung dari komponen.

## Struktur

- `src/routes/`: halaman dan routing berbasis file TanStack Router.
- `src/features/component-catalog/`: halaman katalog, fixture sintetis, dan registry node Pencil.
- `src/components/ui/`: primitive interaktif dan feedback berbasis Base UI bila relevan.
- `src/components/pos/`: reusable product patterns, shell POS, dan modal presentational.
- `src/lib/api/`: Axios, panggilan API, dan tipe OpenAPI.
- `src/lib/query/`: konfigurasi TanStack Query.

## Pemeriksaan

```bash
pnpm lint
pnpm check
pnpm typecheck
pnpm build
```

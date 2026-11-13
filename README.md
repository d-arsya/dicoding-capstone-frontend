# Banyu Bening Resto Frontend

Frontend React, Vite, dan TanStack Router untuk SaaS operasional restoran, dengan Banyu Bening Resto sebagai tenant awal. Selama fase foundation, route `/` menampilkan katalog komponen yang menerjemahkan design system Pencil ke theme dan komponen React bertipe.

## Status multi-tenancy

Produk adalah SaaS multi-tenant. Backend menjadi sumber kebenaran tenant context: staff memperoleh tenant dari session, sedangkan guest memperoleh tenant dari token meja/order. Frontend tidak mengirim `tenant_id` bebas sebagai bukti akses dan tidak melakukan isolasi tenant hanya dengan filter UI.

Bootstrap hostname, cache cleanup session, endpoint platform, dan request API relative sudah tenant-aware. Platform Admin global serta lifecycle tenant termasuk scope; tenant switcher, multi-outlet, billing, dan impersonation tidak termasuk. Production tetap memerlukan deployment smoke test dan bukti isolasi dua tenant sebelum tenant kedua diaktifkan.

Route `/platform/*` pada `admin.tumbass.my.id` memakai sesi Platform Admin environment yang terpisah. UI membuat tenant pending beserta Owner awal, lalu operator mengaktifkannya setelah hostname, sertifikat, dan API diverifikasi. Operasi lintas tenant hanya menggunakan endpoint platform yang tervalidasi.

## Topologi hostname

Satu frontend codebase/build melayani tiga surface:

- public customer pada `www.tumbass.my.id`;
- Platform Admin pada `admin.tumbass.my.id`;
- staff/backoffice tenant awal pada `banyubening.tumbass.my.id` atau custom domain tenant.

Runtime memilih shell dan route berdasarkan hostname yang tervalidasi. Public QR memperoleh tenant dari table/order token; subdomain atau custom domain tenant harus cocok dengan tenant pada session; Platform Admin memakai identity global yang terpisah. Host unknown/pending/reserved tidak boleh fallback ke tenant lain.

Pada startup, frontend mengambil same-origin `GET /api/v1/public/host-context`. Backend menyelesaikan original host dari ingress tepercaya dan mengembalikan surface serta branding aman; response ini tidak menggantikan authorization session.

Semua hostname frontend menunjuk deployment/build Vercel yang sama. Browser production memakai relative `/api`; Vercel Function menandatangani host asal dan meneruskan request ke `api.tumbass.my.id`. DNS record, custom hostname, certificate, dan pemasangan domain dikelola manual. Satu codebase tidak berarti cookie/cache dibagi: platform dan setiap tenant tetap memiliki authentication serta cache boundary terpisah.

## Menjalankan lokal

Gunakan Node.js 24 dan pnpm.

```bash
pnpm install
pnpm dev
```

Salin `.env.example` menjadi `.env.local`, lalu jalankan backend pada port 4050. Semua request browser memakai relative `/api` melalui Vite proxy. Proxy development mempertahankan hostname asli dan dipercaya backend hanya karena koneksinya berasal dari loopback; `INGRESS_SHARED_SECRET` hanya dikonfigurasi pada ingress Vercel dan backend production.

Gunakan satu dev server untuk `www.tumbass.localhost:5173`, `admin.tumbass.localhost:5173`, dan `banyubening.tumbass.localhost:5173`. Custom domain dapat diuji dengan hostname `.test` yang diarahkan ke loopback.

## Prototype mock mode

Prototype menggunakan Mock Service Worker (MSW) pada network boundary ketika `VITE_DATA_MODE=mock`. Konfigurasi tersedia melalui `VITE_MOCK_SCENARIO` dan `VITE_MOCK_LATENCY_MS`. Worker berada di `public/mockServiceWorker.js`; request yang belum memiliki handler akan bypass ke API sehingga catalog tetap dapat berjalan tanpa backend.

Tambahkan handler domain hanya setelah operation/path tersedia di OpenAPI backend. Gunakan tipe dari `src/lib/api/openapi.generated.ts`, envelope API yang sama, dan fixture deterministic. Fixture domain harus memuat minimal dua tenant untuk negative isolation test tanpa mengizinkan tenant selector buatan mock melewati authorization. Saat backend siap, gunakan `VITE_DATA_MODE=api`; frontend tidak melakukan fallback otomatis dari error API ke mock.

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

Resource tenant-owned selalu mengikuti tenant context yang dikeluarkan backend. Public QR flow pada apex memakai token meja/order yang secara internal memetakan tenant; authenticated tenant flow memakai hostname dan session tenant-bound. Platform flow memakai endpoint/capability global terpisah. Mekanisme tenant switching belum diputuskan dan tidak boleh diasumsikan melalui `X-Tenant-Id` atau parameter client.

Production API call menggunakan relative `/api/v1/...`, bukan absolute API origin untuk request browser ber-cookie. Pola ini menjaga host-only cookie pada subdomain maupun custom domain dan menghindari ketergantungan pada third-party cookie.

Target `/auth/me` mengembalikan ringkasan tenant aman untuk identitas tampilan dan namespace Query cache. Pada foundation pertama, login tetap email/password, satu akun terikat ke satu tenant, dan email unik global; frontend tidak menambahkan pemilih tenant sebelum backend memiliki kontrak membership/resolver yang eksplisit.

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

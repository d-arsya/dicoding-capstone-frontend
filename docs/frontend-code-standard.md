# Frontend Code Standard — Tumbass

Dokumen ini menjadi standar kerja frontend SaaS operasional restoran, dengan Banyu Bening Resto sebagai tenant awal. Satu React/Vite codebase melayani public customer, Platform Admin global, dan role internal tenant berdasarkan hostname. Backend tetap menjadi sumber kebenaran untuk surface/tenant context, harga, pajak, diskon, pembayaran, stock, otorisasi, dan business transition.

## Arsitektur

Gunakan pragmatic feature-first. Folder feature dibuat on-demand; jangan membuat skeleton folder kosong.

```text
frontend/src/
├── app/
│   ├── layouts/
│   ├── providers/
│   └── i18n/
├── routes/
├── features/
├── components/
│   ├── ui/
│   └── layout/
├── lib/
│   ├── api/
│   ├── query/
│   ├── realtime/
│   └── utils/
├── locales/
└── mocks/
```

Feature dapat memiliki `components/`, `hooks/`, `queries/`, `schemas/`, `store/`, `locales/`, dan `types.ts` sesuai kebutuhan.

`components/ui/` hanya berisi primitive. `components/layout/` berisi layout lintas feature. Feature tidak boleh mengimpor internal feature lain; promote pola ke boundary bersama hanya setelah pemakaian ulang nyata.

## Routing dan shell

Gunakan TanStack Router file-based routing. `_authenticated` adalah pathless layout; prefix tersebut tidak muncul pada URL.

```text
src/routes/
├── __root.tsx
├── index.tsx
├── platform/
│   ├── route.tsx
│   ├── admins.tsx
│   ├── audit-log.tsx
│   └── tenants*.tsx
├── public/ atau route public yang disetujui
└── tenant/ atau authenticated layout yang disetujui
```

Tidak memakai prefix role, locale, atau tenant slug pada path. Runtime memetakan `www.tumbass.my.id` ke `GuestShell`, `admin.tumbass.my.id` ke `PlatformAdminShell`, dan hostname aktif tenant seperti `banyubening.tumbass.my.id` maupun custom domain ke `CashierShell` atau `BackofficeShell` sesuai session Owner/Admin/Cashier. Guest memperoleh tenant dari token meja/order; tenant hostname harus cocok dengan session. Route guard dan backend tetap menjadi authorization boundary; hostname, navigation, atau `tenant_id` di client bukan mekanisme keamanan. Kitchen/Warehouse belum menjadi role backend.

Saat startup, frontend memanggil same-origin `GET /api/v1/public/host-context`. Response menentukan surface dan branding aman; tenant context authenticated tetap berasal dari `/auth/me`. Frontend tidak mengirim hostname sebagai query/body dan tidak menyimpan hasil bootstrap sebagai bukti authorization.

Platform Admin global dan tenant lifecycle adalah scope aktif. Ia memakai identity/capability global terpisah dan tidak otomatis boleh membuka data operasional tenant. Jika user tenant lintas tenant kelak didukung, backend harus memverifikasi membership dan menerbitkan tenant context baru; frontend tidak boleh mengganti tenant hanya dengan URL, header, atau local storage. Multi-outlet, billing, dan impersonation tetap keputusan terpisah.

Route dan fixture `/platform/*` yang ada dipertahankan sebagai fondasi UI Platform Admin, tetapi mockup bukan kontrak API atau authorization boundary. Create/edit/activate/deactivate tenant harus memakai namespace endpoint platform, capability guard, audit, dan error contract backend.

DNS, wildcard/custom hostname, certificate, dan pemasangan domain pada hosting dikelola manual di luar aplikasi. Frontend hanya menampilkan hostname serta status verifikasi yang diberikan backend; jangan menambah SDK DNS atau tombol yang mengklaim domain dibuat otomatis. Unknown/pending/disabled hostname menampilkan domain-not-configured dan tidak boleh fallback ke tenant awal.

`/` tetap menjadi Component Catalog sementara sampai route produk disetujui untuk menggantikannya.

## Naming dan TypeScript

- File menggunakan `kebab-case`.
- Component dan type utama menggunakan `PascalCase`.
- Hook memakai prefix `use`.
- Store memakai suffix `.store.ts`.
- Schema memakai suffix `.schema.ts`.
- Query dan mutation dikelompokkan per domain.
- Gunakan `import type` untuk type-only imports.
- Gunakan alias `#/`; hindari relative import panjang.
- Pertahankan Prettier: single quote, tanpa semicolon, trailing comma.
- Pertahankan TypeScript strict, `noUnusedLocals`, `noUnusedParameters`, dan `noUncheckedSideEffectImports`.
- Jangan menambah `any`; gunakan type, generic, `unknown`, dan type narrowing.
- Jangan mengedit `routeTree.gen.ts` atau `openapi.generated.ts` secara manual.
- Barrel `index.ts` hanya dipakai sebagai public boundary feature bila diperlukan; jangan membuat barrel di setiap subfolder.

ESLint saat ini menggunakan `@tanstack/eslint-config`. Aturan import ordering tetap menjadi konvensi manual karena lint rule ordering dinonaktifkan di repository.

## React component contract

- Gunakan function component dengan props contract eksplisit.
- Callback memakai pola `on<Event>`.
- Interactive primitive memakai pola controlled/uncontrolled bila relevan: `value/defaultValue/onValueChange` atau `open/defaultOpen/onOpenChange`.
- Teruskan native/Base UI props dengan `...props`.
- Gunakan CVA dan semantic token untuk variant; jangan hardcode brand color.
- Primitive tidak boleh mengimpor feature atau melakukan network request.
- Composite hanya menerima display data dan callbacks.
- Composite tidak menghitung nominal authoritative, menentukan diskon, atau menetapkan business status.
- Loading, empty, error, disabled, invalid, dan success state adalah bagian dari contract.
- Gunakan semantic HTML, label, `aria-invalid`, `aria-describedby`, keyboard focus, dan touch target yang memadai.
- Jangan menghapus outline tanpa pengganti `focus-visible` yang terlihat.

## State dan API ownership

```text
local useState/useReducer → temporary UI state
URL search params         → filter, tab, pagination yang shareable
TanStack Query            → server state/cache/mutation
Zustand                   → client state lintas-route
Backend                   → business truth
```

- Semua API request berada di `src/lib/api/`.
- Browser production memakai relative `/api`; rewrite pada setiap frontend hostname meneruskannya ke canonical API. Absolute API origin tidak dipakai untuk authentication request pada custom domain.
- Query hook tidak memanggil Axios langsung.
- Query key stabil dan dikelompokkan per domain.
- Semua query key diawali surface context. Query Platform Admin memakai namespace platform; query tenant memakai tenant dari `/auth/me`; query guest memakai table/order token.
- Query key staff tenant-owned wajib memuat identitas tenant aktif yang berasal dari response/session backend. Query guest memakai table/order token sebagai namespace karena tenant ID tidak perlu diekspos. Cache tenant lama dibersihkan saat logout, session berubah, atau tenant context berganti.
- `/auth/me` menjadi sumber ringkasan tenant untuk authenticated cache namespace. Login baseline tetap email/password dengan satu akun pada satu tenant; frontend tidak mengirim tenant selector sampai kontrak membership/resolver tersedia.
- Mutation menginvalidasi query terkait setelah sukses.
- Zustand persist hanya menyimpan draft atau preference dengan `partialize`, `version`, dan `migrate`.
- Jangan menyimpan access token, tenant authorization, final price, final total, stock, payment status, atau transition result di Zustand.
- Centrifuge hanya diakses melalui adapter di `src/lib/realtime/`.
- Event realtime menginvalidasi atau memperbarui Query cache; event client bukan sumber kebenaran bisnis.

## Form, table, chart, QR, dan notification

- Form kompleks memakai React Hook Form + Zod.
- Frontend validation hanya untuk UX; backend tetap memvalidasi invariant final.
- Server field errors dipetakan ke form tanpa mengubah business rule.
- TanStack Table dipakai untuk tabel sorting, filtering, pagination, selection, atau editing.
- TanStack Virtual hanya ditambahkan setelah jumlah row membuktikan kebutuhan.
- Recharts hanya dipakai pada dashboard; jangan menambah chart library kedua.
- `qrcode.react` dan print CSS dipakai untuk QR/print sederhana.
- Satu Sonner `Toaster` berada pada application provider/shell.
- Jangan menambah payment SDK, AI browser SDK, barcode scanner, atau fitur realtime tambahan tanpa scope yang disetujui.

## Internationalization

- Runtime memakai `i18next` + `react-i18next`.
- Locale hanya disimpan lokal; default dan fallback adalah `id`.
- Tidak ada `/id` atau `/en` pada URL.
- Global copy berada di `src/locales/{id,en}/common.json`.
- Copy domain berada pada namespace feature masing-masing.
- Semua UI copy, aria label, validation message, status, dan toast memakai translation key.
- API enum/status berbahasa Inggris dipetakan ke translation key.
- Format tanggal, angka, dan IDR memakai `Intl`.

## Mock-first development

Prototype menggunakan MSW pada network boundary agar Axios dan TanStack Query tetap melewati lifecycle production.

```text
frontend/
├── public/mockServiceWorker.js
└── src/mocks/
    ├── browser.ts
    ├── handlers/
    ├── repositories/
    ├── fixtures/
    ├── scenarios/
    └── realtime/
```

MSW hanya aktif saat `VITE_DATA_MODE=mock`. Handler menggunakan path, request, response, envelope `{ success, data, meta, error }`, dan status HTTP yang sama dengan backend. DTO dan response type diambil dari `openapi.generated.ts`; jangan membuat tipe mock paralel.

Environment yang didukung:

```text
VITE_DATA_MODE=mock|api
VITE_MOCK_SCENARIO=success|empty|error|unauthorized
VITE_MOCK_LATENCY_MS=300
```

Development dapat memakai `mock` untuk harness komponen lama, sedangkan production selalu memakai `api`. Tidak boleh ada fallback otomatis dari API error ke mock. Surface public, platform, dan tenant aktif tidak menampilkan banner mock dan tidak memakai fixture sebagai fallback data.

Fixture harus deterministic, sintetis, diberi label, dan tidak memakai random ID, random delay, atau data pribadi. Sediakan minimal dua tenant sintetis agar cross-tenant denial dan cache isolation dapat diuji; fixture bukan sumber authorization. Mutation mock memakai in-memory repository yang selalu di-scope tenant. Reload boleh mereset data mock; persistence hanya untuk draft atau UI preference yang disepakati.

Setiap domain mock minimal menyediakan success, loading, empty, validation error, unauthorized/forbidden, server error, retry, mutation success, mutation failure, dan stale/refetch state. Handler bisnis baru ditambahkan setelah operation/path OpenAPI tersedia; jangan mengarang kontrak backend.

Mock authentication memakai seeded Platform Admin global serta account terpisah untuk `cashier`, `admin`, dan `owner` tenant. Account tenant terikat ke satu tenant aktif dan satu role. Negative scenario harus memastikan account tenant A tidak dapat membaca identifier tenant B, platform credential tidak berlaku pada tenant host, dan tenant credential tidak berlaku pada platform/tenant lain. Tidak ada tenant switcher production sebelum kontraknya disetujui.

Centrifugo memiliki typed mock event adapter di `src/mocks/realtime/`. Event simulasi hanya aktif pada development/demo harness dan tidak menggantikan backend authority.

## Multi-domain development dan deployment

Development menjalankan satu Vite server untuk beberapa hostname:

```text
http://www.tumbass.localhost:5173
http://admin.tumbass.localhost:5173
http://banyubening.tumbass.localhost:5173
```

Vite proxy meneruskan `/api` ke backend `127.0.0.1:4050`. Bila nested localhost bermasalah, gunakan `lvh.me` atau hostname `.test` pada hosts file. Custom-domain scenario wajib memakai hostname berbeda, bukan hanya path berbeda. Daftar allowed host menggunakan daftar/suffix development yang terbatas; jangan memakai `allowedHosts: true`.

Production memasang seluruh hostname pada deployment frontend yang sama dan me-rewrite `/api/:path*` ke canonical API. Rewrite meneruskan cookie/header/`Set-Cookie`, menulis original host dari ingress tepercaya, dan tidak meng-cache response API. Penambahan tenant/domain tidak memerlukan rebuild. Runbook manual domain mencakup mapping backend, DNS, certificate/hosting, S3 CORS, Centrifugo allowed origin, aktivasi, serta smoke test host-context/cookie/CSRF/upload/realtime. Frontend tidak mengelola DNS.

## Data flow dan migration ke backend

1. Prototype berjalan dengan `VITE_DATA_MODE=mock`.
2. Backend menyediakan `/openapi.json`.
3. Jalankan `pnpm api:types` setelah kontrak berubah.
4. Cocokkan handler MSW dengan operation/path terbaru.
5. Jalankan frontend dengan `VITE_DATA_MODE=api`.
6. Verifikasi envelope, error status, Query invalidation, tenant isolation, authorization, dan realtime token.
7. Nonaktifkan worker MSW pada production; fixture boleh dipertahankan untuk demo/dev.

Perpindahan mock ke backend tidak boleh mengubah component API. Perubahan hanya berada pada environment mode, handler, fixture, dan kontrak API.

## Verification checklist

```bash
pnpm lint
pnpm check
pnpm typecheck
pnpm build
```

Review manual wajib memeriksa loading, empty, error, retry, disabled, invalid form, keyboard focus, mobile layout, locale `id`/`en`, ketiga hostname surface, host unknown/reserved, pergantian session, tenant inactive, cache setelah logout/login, serta bahwa tidak ada business truth atau tenant authorization yang berasal dari fixture atau Zustand.

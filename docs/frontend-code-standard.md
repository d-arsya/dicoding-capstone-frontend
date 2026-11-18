# Frontend Code Standard — Tumbass

Dokumen ini menjadi standar kerja frontend SaaS operasional restoran, dengan Banyu Bening Resto sebagai tenant awal. Satu React/Vite codebase melayani public customer, Platform Admin global, dan role internal tenant berdasarkan hostname. Backend tetap menjadi sumber kebenaran untuk surface/tenant context, harga, pajak, diskon, pembayaran, stock, otorisasi, dan business transition.

## Arsitektur

Gunakan pragmatic feature-first. Folder feature dibuat on-demand; jangan membuat skeleton folder kosong.

```text
frontend/src/
├── app/                      # host context (surface dari hostname)
├── routes/                   # file route tipis: guard, validateSearch, render page
├── features/<feature>/
│   ├── <name>-page.tsx       # satu page component per file
│   ├── components/           # bagian yang dipakai beberapa page feature ini
│   ├── <feature>.schema.ts   # schema Zod form + test-nya
│   └── <feature>-format.ts   # label/formatter khusus feature
├── hooks/use-<domain>.ts     # query/mutation hook per modul API
├── components/
│   ├── ui/                   # primitive
│   └── layout/
├── lib/
│   ├── api/                  # client, errors, satu modul per domain, openapi.generated.ts
│   ├── auth/                 # route guard tenant
│   ├── query/
│   ├── realtime/             # useRealtimeInvalidation
│   └── format.ts, utils.ts
└── mocks/
```

Folder feature dibuat on-demand. Tidak ada `i18n/`, `locales/`, atau Zustand store; copy produk ditulis langsung dalam Bahasa Indonesia.

`components/ui/` hanya berisi primitive. `components/layout/` berisi layout lintas feature. Feature tidak boleh mengimpor internal feature lain; promote pola ke boundary bersama hanya setelah pemakaian ulang nyata.

## Routing dan shell

Gunakan TanStack Router file-based routing. `_authenticated` adalah pathless layout; prefix tersebut tidak muncul pada URL.

```text
src/routes/
├── __root.tsx
├── index.tsx
├── login.tsx
├── app.tsx
├── change-password.tsx
├── staff.tsx
├── platform/
│   ├── route.tsx
│   ├── admins.tsx
│   ├── audit-log.tsx
│   └── tenants*.tsx
└── route prototype operasional yang sementara redirect ke /app
```

Tidak memakai prefix role, locale, atau tenant slug pada path. Runtime memetakan `www.tumbass.my.id` ke `GuestShell`, `admin.tumbass.my.id` ke `PlatformAdminShell`, dan hostname aktif tenant seperti `banyubening.tumbass.my.id` maupun custom domain ke `CashierShell` atau `BackofficeShell` sesuai session Owner/Admin/Cashier. Guest memperoleh tenant dari token meja/order; tenant hostname harus cocok dengan session. Route guard dan backend tetap menjadi authorization boundary; hostname, navigation, atau `tenant_id` di client bukan mekanisme keamanan. Kitchen/Warehouse belum menjadi role backend.

Saat startup, frontend memanggil same-origin `GET /api/v1/public/host-context`. Response menentukan surface dan branding aman; tenant context authenticated tetap berasal dari `/auth/me`. Frontend tidak mengirim hostname sebagai query/body dan tidak menyimpan hasil bootstrap sebagai bukti authorization.

Platform Admin global dan tenant lifecycle adalah scope aktif. Ia memakai identity/capability global terpisah dan tidak otomatis boleh membuka data operasional tenant. Jika user tenant lintas tenant kelak didukung, backend harus memverifikasi membership dan menerbitkan tenant context baru; frontend tidak boleh mengganti tenant hanya dengan URL, header, atau local storage. Multi-outlet, billing, dan impersonation tetap keputusan terpisah.

Tenant management `/platform/tenants` memakai API Platform Admin nyata. Route `/platform/admins` dan `/platform/audit-log` hanya redirect ke tenant management karena Platform Admin tunggal berasal dari environment dan global audit log bukan scope UI aktif. Create/edit/activate/deactivate tenant harus memakai namespace endpoint platform, capability guard, audit, dan error contract backend.

DNS, wildcard/custom hostname, certificate, dan pemasangan domain pada hosting dikelola manual di luar aplikasi. Frontend hanya menampilkan hostname serta status verifikasi yang diberikan backend; jangan menambah SDK DNS atau tombol yang mengklaim domain dibuat otomatis. Unknown/pending/disabled hostname menampilkan domain-not-configured dan tidak boleh fallback ke tenant awal.

`/` pada public surface menampilkan landing Tumbass. Component Catalog tetap menjadi referensi internal dan tidak dipasang sebagai route produk.

## Naming dan TypeScript

- File menggunakan `kebab-case`.
- Component dan type utama menggunakan `PascalCase`.
- Component adalah `export function Name()` dengan named export; tidak ada default export atau arrow-const component.
- Props ditulis `type NameProps = { ... }`. Prop opsional yang bisa menerima `undefined` dari pemanggil ditulis `?: T | undefined`.
- Hook memakai prefix `use`.
- Schema memakai suffix `.schema.ts` dan memiliki test Vitest untuk aturan yang tidak trivial.
- Query dan mutation dikelompokkan per domain di `src/hooks/use-<domain>.ts`.
- Gunakan `import type` untuk type-only imports (ESLint `consistent-type-imports`).
- Gunakan alias `#/`; hindari relative import panjang.
- Pertahankan Prettier: single quote, tanpa semicolon, trailing comma.
- Pertahankan TypeScript strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, dan `noUncheckedSideEffectImports`.
- `any` dilarang (ESLint error); gunakan type, generic, `unknown`, dan type narrowing. Variable yang sengaja tidak dipakai diawali `_`.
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
TanStack Query            → server state/cache/mutation (melalui src/hooks)
Backend                   → business truth
```

- Semua API request berada di `src/lib/api/`. Input/body memakai `QueryOf`/`BodyOf` dari `client.ts` di atas `openapi.generated.ts`.
- Component tidak memanggil `useQuery`/`useMutation` langsung dan tidak menyusun query key manual; gunakan hook `src/hooks/use-<domain>.ts` dan key factory modul API.
- Hook mutation memegang efek cache (invalidate/setQueryData/clear). Navigasi, toast, dan penutupan dialog diberikan component lewat `mutate(input, { onSuccess, onError })`.
- Pesan error API selalu melalui `apiErrorMessage(error, fallback)` dari `src/lib/api/errors.ts`. Tidak ada toast error global; setiap mutation menentukan apakah error tampil sebagai toast atau inline.
- Request tenant yang gagal 401 di-refresh sekali oleh interceptor di `lib/api/tenant.ts`; path auth, public, dan platform dikecualikan.
- Browser production memakai relative `/api`; rewrite pada setiap frontend hostname meneruskannya ke canonical API. Absolute API origin tidak dipakai untuk authentication request pada custom domain.
- Query hook tidak memanggil Axios langsung.
- Query key stabil dan dikelompokkan per domain.
- Semua query key diawali surface context. Query Platform Admin memakai namespace platform; query tenant memakai tenant dari `/auth/me`; query guest memakai table/order token.
- Query key staff tenant-owned wajib memuat identitas tenant aktif yang berasal dari response/session backend. Query guest memakai table/order token sebagai namespace karena tenant ID tidak perlu diekspos. Cache tenant lama dibersihkan saat logout, session berubah, atau tenant context berganti.
- `/auth/me` menjadi sumber ringkasan tenant untuk authenticated cache namespace. Login baseline tetap email/password dengan satu akun pada satu tenant; frontend tidak mengirim tenant selector sampai kontrak membership/resolver tersedia.
- Mutation menginvalidasi query terkait setelah sukses.
- Zustand tidak dipakai. Tambahkan hanya untuk client state lintas-route yang nyata, dengan persist `partialize`/`version`/`migrate`; jangan pernah menyimpan token, otorisasi tenant, harga/total final, stok, status pembayaran, atau hasil transisi di client store.
- Centrifuge hanya diakses melalui `useRealtimeInvalidation` di `src/lib/realtime/`.
- Search params divalidasi dengan schema Zod pada `validateSearch`, memakai `.catch()` agar nilai URL yang salah jatuh ke default. Guard role memakai opsi `roles` pada `requireTenantSession` atau `requireRole`.
- Event realtime menginvalidasi atau memperbarui Query cache; event client bukan sumber kebenaran bisnis.

## Form, table, chart, QR, dan notification

- Semua form memakai React Hook Form + `zodResolver` dengan `mode: 'onTouched'` dan `<form noValidate>`. Error tampil inline di bawah field (`error` pada `InputField`/`TextareaField`/`DropdownField`), bukan dengan menonaktifkan tombol submit.
- Frontend validation hanya untuk UX dan tidak boleh lebih ketat dari schema backend; backend tetap memvalidasi invariant final.
- Server field errors dipetakan ke form tanpa mengubah business rule.
- Dropdown selalu `DropdownField` (Base UI); `<select>` native dilarang. Input rupiah selalu `MoneyInput`.
- List yang dipaginasi server memakai `Table`/`TableCard` + `TablePagination`; `DataTable` (TanStack Table) hanya untuk tabel yang dipaginasi di client. Grid kartu tetap kartu; layar < `md` boleh memakai kartu.
- Loading, empty, dan error memakai `Skeleton` dan `FeedbackState`.
- TanStack Virtual hanya ditambahkan setelah jumlah row membuktikan kebutuhan.
- Recharts hanya dipakai pada dashboard; jangan menambah chart library kedua.
- `qrcode.react` dan print CSS dipakai untuk QR/print sederhana.
- Satu Sonner `Toaster` berada pada application provider/shell.
- Jangan menambah payment SDK, AI browser SDK, barcode scanner, atau fitur realtime tambahan tanpa scope yang disetujui.

## Bahasa dan internationalization

- Copy produk aktif memakai Bahasa Indonesia. Runtime `i18next` + `react-i18next` tetap tersedia untuk migrasi bertahap dan komponen lama.
- Locale hanya disimpan lokal; default dan fallback adalah `id` bila suatu feature memakai translation key.
- Tidak ada `/id` atau `/en` pada URL.
- Global copy berada di `src/locales/{id,en}/common.json`.
- Copy domain berada pada namespace feature masing-masing.
- Feature baru boleh memakai copy Bahasa Indonesia langsung selama belum ada namespace translation aktif; jangan mencampur bahasa dalam satu flow.
- API enum/status berbahasa Inggris dipetakan ke translation key.
- Format tanggal, angka, dan IDR memakai `Intl`.

## Prototype dan batas mock

Infrastruktur MSW dipertahankan untuk harness prototype lama. Handler domain aktif belum tersedia dan tidak boleh dibuat sebelum kontrak OpenAPI terkait ada.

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

Jika fixture baru benar-benar diperlukan, fixture harus deterministic, sintetis, diberi label, dan tidak memakai random ID, random delay, atau data pribadi. Fixture bukan sumber authorization. Reload boleh mereset data mock; persistence hanya untuk draft atau UI preference yang disepakati.

Setiap domain mock minimal menyediakan success, loading, empty, validation error, unauthorized/forbidden, server error, retry, mutation success, mutation failure, dan stale/refetch state. Handler bisnis baru ditambahkan setelah operation/path OpenAPI tersedia; jangan mengarang kontrak backend.

Authentication Platform Admin dan tenant tidak memakai mock. Negative scenario harus memastikan account tenant A tidak dapat membaca identifier tenant B, platform credential tidak berlaku pada tenant host, dan tenant credential tidak berlaku pada platform/tenant lain. Tidak ada tenant switcher production sebelum kontraknya disetujui.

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

1. Backend menyediakan `/openapi.json`.
2. Jalankan `pnpm api:types` setelah kontrak berubah.
3. Implementasikan request melalui modul bertipe di `src/lib/api/`.
4. Jalankan frontend dengan API sebenarnya.
5. Verifikasi envelope, error status, Query invalidation, tenant isolation, authorization, dan realtime token.
6. Handler MSW opsional hanya untuk harness development yang memang memerlukannya; production tidak menjalankan worker.

Perpindahan mock ke backend tidak boleh mengubah component API. Perubahan hanya berada pada environment mode, handler, fixture, dan kontrak API.

## Verification checklist

```bash
pnpm lint
pnpm check
pnpm typecheck
pnpm build
```

Review manual wajib memeriksa loading, empty, error, retry, disabled, invalid form, keyboard focus, mobile layout, locale `id`/`en`, ketiga hostname surface, host unknown/reserved, pergantian session, tenant inactive, cache setelah logout/login, serta bahwa tidak ada business truth atau tenant authorization yang berasal dari fixture atau Zustand.

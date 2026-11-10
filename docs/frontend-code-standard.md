# Frontend Code Standard — Banyu Bening

Dokumen ini menjadi standar kerja frontend Banyu Bening Resto. Frontend adalah satu React/Vite application untuk guest QR ordering dan seluruh role internal. Backend tetap menjadi sumber kebenaran untuk harga, pajak, diskon, pembayaran, stock, otorisasi, dan business transition.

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
├── login.tsx
├── menu/$tableToken.tsx
├── review/$orderToken.tsx
└── _authenticated/
    ├── route.tsx
    ├── orders.tsx
    ├── products.tsx
    ├── inventory.tsx
    ├── stock-opname.tsx
    ├── kitchen-display.tsx
    ├── dashboard.tsx
    └── settings.tsx
```

Tidak memakai prefix role atau locale pada URL. Session memiliki tepat satu role dan memilih shell: `GuestShell`, `CashierShell`, `KitchenShell`, `WarehouseShell`, atau `OwnerShell`. Route guard dan backend tetap menjadi authorization boundary; menyembunyikan navigation bukan mekanisme keamanan.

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
- Query hook tidak memanggil Axios langsung.
- Query key stabil dan dikelompokkan per domain.
- Mutation menginvalidasi query terkait setelah sukses.
- Zustand persist hanya menyimpan draft atau preference dengan `partialize`, `version`, dan `migrate`.
- Jangan menyimpan access token, final price, final total, stock, payment status, atau transition result di Zustand.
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

Development dapat default ke `mock`, sedangkan production selalu default ke `api`. Tidak boleh ada fallback otomatis dari API error ke mock. Mode mock harus menampilkan indikator `Data simulasi`.

Fixture harus deterministic, sintetis, diberi label, dan tidak memakai random ID, random delay, atau data pribadi. Mutation mock memakai in-memory repository. Reload boleh mereset data mock; persistence hanya untuk draft atau UI preference yang disepakati.

Setiap domain mock minimal menyediakan success, loading, empty, validation error, unauthorized/forbidden, server error, retry, mutation success, mutation failure, dan stale/refetch state. Handler bisnis baru ditambahkan setelah operation/path OpenAPI tersedia; jangan mengarang kontrak backend.

Mock authentication memakai seeded account terpisah untuk `cashier`, `kitchen`, `warehouse`, dan `owner`. Setiap account hanya memiliki satu role dan tidak ada role switcher production.

Centrifugo memiliki typed mock event adapter di `src/mocks/realtime/`. Event simulasi hanya aktif pada development/demo harness dan tidak menggantikan backend authority.

## Data flow dan migration ke backend

1. Prototype berjalan dengan `VITE_DATA_MODE=mock`.
2. Backend menyediakan `/openapi.json`.
3. Jalankan `pnpm api:types` setelah kontrak berubah.
4. Cocokkan handler MSW dengan operation/path terbaru.
5. Jalankan frontend dengan `VITE_DATA_MODE=api`.
6. Verifikasi envelope, error status, Query invalidation, authorization, dan realtime token.
7. Nonaktifkan worker MSW pada production; fixture boleh dipertahankan untuk demo/dev.

Perpindahan mock ke backend tidak boleh mengubah component API. Perubahan hanya berada pada environment mode, handler, fixture, dan kontrak API.

## Verification checklist

```bash
pnpm lint
pnpm check
pnpm typecheck
pnpm build
```

Review manual wajib memeriksa loading, empty, error, retry, disabled, invalid form, keyboard focus, mobile layout, locale `id`/`en`, serta bahwa tidak ada business truth yang berasal dari fixture atau Zustand.

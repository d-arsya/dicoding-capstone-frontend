# Frontend Release Roadmap

Status: `v0.3.0` telah dirilis sebagai master data tenant berbasis API; target berikutnya adalah `v0.4.0` Customer QR ordering.

Target operasional pertama: `v1.0.0`

## Aturan versioning

Frontend mengikuti Semantic Versioning secara independen dari backend.

- `0.x.0` menambahkan flow pengguna atau surface utama sebelum frontend siap operasional penuh.
- `0.x.y` memperbaiki bug, accessibility, kontrak kecil, atau regresi pada milestone yang sudah dirilis.
- Setiap versi menunjuk satu commit immutable melalui Git tag `vX.Y.Z` dan GitHub pre-release.
- Release notes menyebut compatibility backend minimum, flow aktif, known limitation, dan route prototype yang belum terhubung.
- Perubahan backend tidak otomatis menaikkan versi frontend; frontend naik versi hanya saat consumer behavior atau kontraknya berubah.

## Riwayat release

| Versi   | Commit                                     | Outcome                                                                                                 |
| ------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `0.0.1` | `2a13f23dfe2b22f305cc01c2baf866c2cdbde69f` | Fondasi React/Vite, komponen, design tokens, dan prototype operasional.                                 |
| `0.1.0` | `1420a72db31fc7141a59433e72c57ccfdcd856fe` | Fondasi satu build multi-surface, host context, serta signed same-origin API ingress.                   |
| `0.1.1` | `0c874a902cc5b41b76249bdf2505752c69798393` | Tenant management Platform Admin memakai backend nyata.                                                 |
| `0.2.0` | `9dac8b1be8fc133ad328997cc4e574f993d8c493` | Landing publik, tenant authentication, staff management, rebrand Tumbass, dan sidebar tenant responsif. |

## Roadmap menuju v1.0.0

| Versi        | Outcome                         | Acceptance gate                                                                                                                                      |
| ------------ | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0.3.0`      | Master data tenant aktif        | Konfigurasi restoran, QRIS, pajak, kategori, menu, opsi, gambar, meja, dan QR memakai API tenant-scoped; prototype/fixture tidak menjadi fallback.   |
| `0.4.0`      | Customer QR ordering            | Scan/open token meja, katalog tenant, cart, create order idempoten, cash/QRIS selection, tracking, expiry, dan error state memakai API nyata.        |
| `0.5.0`      | Cashier payment dan fulfillment | Queue/detail Cashier, konfirmasi tunai, proof QRIS review, fulfillment maju, realtime invalidation, dan retry tanpa menggandakan mutation.           |
| `0.6.0`      | Inventory dan BOM aktif         | Ingredient, purchase, stock batch, ledger, BOM, dan availability memakai API tenant-scoped dengan state operasional yang dapat diuji.                |
| `0.7.0`      | Owner reporting dan operasional | Dashboard, shift, stock opname, laporan dasar, serta review hanya diaktifkan setelah kontrak backend terkait tersedia dan istilah laporan disetujui. |
| `0.8.0`      | Hardening dan UAT               | Accessibility, responsive state, cache/session isolation, custom-domain smoke, error recovery, performance, dan end-to-end UAT tiga surface lulus.   |
| `1.0.0-rc.N` | Release candidate               | Hanya perbaikan hasil UAT dan compatibility; perubahan flow besar menghasilkan milestone baru.                                                       |
| `1.0.0`      | Frontend SaaS siap digunakan    | Public QR → order → payment → Cashier → inventory/reporting berjalan end-to-end per tenant tanpa data/cache silang.                                  |

## Compatibility aktif

| Frontend | Backend minimum | Catatan                                                                                                               |
| -------- | --------------- | --------------------------------------------------------------------------------------------------------------------- |
| `0.2.0`  | `0.6.0`         | Host context, Platform Admin, tenant auth, staff update email, reset credential, dan tenant-aware session diperlukan. |
| `0.3.0`  | `0.6.1`         | Master data tenant dan generated OpenAPI types memerlukan patch kontrak eksplisit `v0.6.1`.                           |

## Di luar roadmap aktif

Billing, multi-outlet, tenant switcher, impersonation, payment gateway, KDS, marketplace integration, dan AI tidak memperoleh versi frontend sebelum kontrak produknya disetujui. Ekspor HTML desain adalah referensi visual; keputusan implementasi akhir tetap berada pada code review dan acceptance criteria flow aktif.

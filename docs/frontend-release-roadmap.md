# Frontend Release Roadmap

Status: `v0.8.0` Owner reporting telah dirilis; development berikutnya adalah customer feedback menuju `v0.9.0`.

Target operasional pertama: `v1.0.0`

## Aturan versioning

Frontend mengikuti Semantic Versioning secara independen dari backend.

- `0.x.0` menambahkan flow pengguna atau surface utama sebelum frontend siap operasional penuh.
- `0.x.y` memperbaiki bug, accessibility, kontrak kecil, atau regresi pada milestone yang sudah dirilis.
- Setiap versi menunjuk satu commit immutable melalui lightweight Git tag `vX.Y.Z`.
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

| Versi        | Outcome                       | Acceptance gate                                                                                                                                    |
| ------------ | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0.3.0`      | Master data tenant aktif      | Konfigurasi restoran, QRIS, pajak, kategori, menu, opsi, gambar, meja, dan QR memakai API tenant-scoped; prototype/fixture tidak menjadi fallback. |
| `0.4.0`      | Customer ordering dan Cashier | QR ordering, tracking, cash/QRIS manual, queue/detail Cashier, proof review, fulfillment, realtime invalidation, dan retry memakai API nyata.      |
| `0.5.0`      | Inventory dan BOM aktif       | Ingredient, purchase, stock batch, ledger, expiry read-only, BOM, dan availability memakai API tenant-scoped; prototype tidak menjadi fallback.    |
| `0.6.0`      | Cashier operations            | Shift, void sebelum Paid, order tambahan, dan struk hanya diaktifkan setelah backend `v0.7.0` tersedia.                                            |
| `0.7.0`      | Stock opname                  | Adjustment stok Admin dan riwayat read-only Owner memakai backend `v0.8.0`; fixture tidak menjadi fallback.                                        |
| `0.8.0`      | Owner reporting               | Laporan Paid, shift, pembelian, HPP/gross profit, adjustment stok, stok kritis, dan expiry memakai backend `v0.9.0`.                               |
| `0.9.0`      | Customer feedback             | Rating dan komentar order Paid hanya diaktifkan setelah backend `v0.10.0` tersedia.                                                                |
| `0.10.0`     | Hardening dan UAT             | Accessibility, responsive state, cache/session isolation, custom-domain smoke, error recovery, performance, dan end-to-end UAT tiga surface lulus. |
| `1.0.0-rc.N` | Release candidate             | Hanya perbaikan hasil UAT dan compatibility; perubahan flow besar menghasilkan milestone baru.                                                     |
| `1.0.0`      | Frontend SaaS siap digunakan  | Public QR → order → payment → Cashier → inventory/reporting berjalan end-to-end per tenant tanpa data/cache silang.                                |

## Compatibility aktif

| Frontend | Backend minimum | Catatan                                                                                                               |
| -------- | --------------- | --------------------------------------------------------------------------------------------------------------------- |
| `0.2.0`  | `0.6.0`         | Host context, Platform Admin, tenant auth, staff update email, reset credential, dan tenant-aware session diperlukan. |
| `0.3.0`  | `0.6.1`         | Master data tenant dan generated OpenAPI types memerlukan patch kontrak eksplisit `v0.6.1`.                           |
| `0.4.0`  | `0.6.2`         | Order snapshot nullable, pagination Cashier, Customer QR Ordering, payment proof, dan fulfillment tersedia stabil.    |
| `0.5.0`  | `0.6.2`         | Ingredient, purchase, batch, ledger, expiry, recipe/BOM, availability, dan restock view memakai API stabil.           |
| `0.6.0`  | `0.7.0`         | Shared Cashier shift, additional invoice, void, manual QRIS Cashier, dan receipt memakai API stabil.                  |
| `0.7.0`  | `0.8.0`         | Stock Opname Admin dan riwayat read-only Owner memakai endpoint tenant-scoped backend.                                |
| `0.8.0`  | `0.9.0`         | Dashboard, rincian keuangan, dan riwayat shift Owner memakai endpoint reporting tenant-scoped backend.                |

## Di luar roadmap aktif

Billing, multi-outlet, tenant switcher, impersonation, payment gateway, KDS, marketplace integration, dan AI tidak memperoleh versi frontend sebelum kontrak produknya disetujui. Ekspor HTML desain adalah referensi visual; keputusan implementasi akhir tetap berada pada code review dan acceptance criteria flow aktif.

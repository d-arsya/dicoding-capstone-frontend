# Changelog

Semua perubahan penting frontend dicatat di dokumen ini. Frontend memakai versioning sendiri dan tidak mengikuti nomor versi backend.

## [Unreleased]

### Changed

- Seluruh feature membaca dan menulis data melalui hook `src/hooks/use-<domain>.ts`; form memakai React Hook Form + Zod dengan error inline; dropdown native diganti `DropdownField` dan input rupiah memakai `MoneyInput`.
- Halaman besar dipecah menjadi satu page per file; grafik penjualan harian memakai Recharts; teks pagination berbahasa Indonesia.
- Sesi tenant yang kedaluwarsa di-refresh otomatis sekali saat request mendapat 401; jika gagal, pengguna diarahkan ke login.
- Standar kode diperketat: TypeScript `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns`, larangan `any`, Vitest, dan CI (lint, format, typecheck, test, build).

### Fixed

- Pilihan QRIS terverifikasi, PIN void, dan draf pesanan tambahan di kasir tidak lagi terbawa ke pesanan lain saat kasir berpindah pesanan.

### Removed

- 167 file prototipe dan aset yang tidak terpakai, i18n yang tidak aktif, `bun.lock`, serta dependensi i18next, zustand, date-fns, dan react-day-picker.

### Known limitations

- Acceptance browser untuk seluruh layar hasil refactor belum dilakukan.

## [0.8.0] - 2026-11-18

### Added

- Dashboard Owner API-backed dengan preset tanggal, rincian keuangan, HPP tercakup, top menu, shift, pembelian, Stock Opname, stok kritis, dan kedaluwarsa.
- Riwayat shift ditutup dengan pagination serta route Owner-only untuk dashboard dan rincian keuangan.

### Changed

- Owner kini diarahkan dari `/app` ke `/dashboard`; fixture dashboard dan shell prototype yang tidak terpakai telah dihapus.

### Compatibility

- Versi ini memerlukan backend minimum `v0.9.0`; generated OpenAPI types berasal dari kontrak backend tersebut.

### Known limitations

- Acceptance browser Owner untuk dashboard, rincian keuangan, dan riwayat shift masih harus diselesaikan pada environment deployment.

## [0.7.0] - 2026-11-17

### Added

- Stock Opname API-backed untuk riwayat, penghitungan penuh atau bahan terpilih, snapshot stok per bahan, review selisih, posting adjustment, dan pembatalan.
- Admin dapat mengubah stok melalui Stock Opname; Owner memperoleh akses baca saja tanpa mutation control.

### Changed

- Route Stock Opname tidak lagi menampilkan placeholder atau memakai fixture store sebagai runtime fallback.

### Known limitations

- Generated OpenAPI types dan acceptance browser Admin/Owner masih harus diselesaikan terhadap backend Stock Opname pada environment deployment.

## [0.6.0] - 2026-11-16

### Added

- Cashier shift banner dan dialog opening/closing cash dengan ringkasan Tunai, QRIS, expected cash, dan variance.
- Additional-order builder tenant-scoped, void dengan PIN Owner, manual QRIS acknowledgement, serta browser-printable receipt 58 mm.

### Changed

- Cashier query/realtime invalidation kini tenant-aware dan operasi keuangan menyimpan idempotency key stabil sampai server mengonfirmasi berhasil.

### Known limitations

- Acceptance browser Cashier lintas dua session tetap harus diselesaikan pada environment deployment.

### Compatibility

- Versi ini memerlukan backend minimum `v0.7.0`; generated OpenAPI types berasal dari kontrak backend tersebut.

## [0.5.0] - 2026-11-16

### Added

- Inventory tenant pada `/inventory` untuk daftar/detail bahan, stok valid/kedaluwarsa, batch FEFO, dan ledger immutable.
- Alur pembelian Admin untuk membuat, mengubah, membatalkan, dan menerima draf dengan idempotency key stabil; Owner memperoleh akses baca saja.
- Editor resep/BOM Admin untuk komponen dasar dan signed option adjustment dengan penanganan revision conflict.
- Tampilan kedaluwarsa dan restock berbasis data backend; draf restock dan Stock Opname menampilkan state “Belum tersedia”.

### Changed

- Navigasi prototype Inventory kini memakai API tenant-scoped dan tidak lagi memakai fixture/store sebagai runtime aktif.
- Cashier ditolak dari seluruh route Inventory; route resep disembunyikan serta ditolak untuk Owner.

### Compatibility

- Release ini memakai backend minimum `v0.6.2`; tidak ada endpoint atau aturan bisnis backend baru.

## [0.4.0] - 2026-11-16

### Added

- Customer QR ordering pada `/menu/:tableToken` dengan katalog tenant, opsi item, cart persisten, checkout idempoten, dan pembayaran tunai/QRIS.
- Tracking publik pada `/orders/:orderToken` dengan upload bukti QRIS, status realtime Centrifuge, fallback polling, expiry, dan resubmission setelah penolakan.
- Cashier queue pada `/cashier` untuk konfirmasi pembayaran tunai, review bukti QRIS, dan memproses status fulfillment.

### Compatibility

- Release ini memakai backend minimum `v0.6.2` untuk nullable order snapshot dan envelope pagination Cashier yang stabil.

## [0.3.0] - 2026-11-15

### Added

- Pengaturan restoran dan QRIS statis berbasis API nyata untuk Owner/Admin.
- Riwayat tarif pajak, penjadwalan tarif baru, dan pembatalan tarif masa depan.
- Master kategori, menu, availability, gambar WebP, grup opsi, dan pilihan untuk Admin.
- Master meja, QR ordering URL, aktivasi, dan rotasi token untuk Admin.

### Changed

- Route `/settings` kini menjadi backoffice master data dengan guard role dan Query cache tenant-scoped.
- Prototype master data tidak lagi menjadi fallback ketika API gagal; UI menampilkan loading, empty, error, dan retry state.
- Generated OpenAPI types diperbarui dari backend `v0.6.1`.

### Compatibility

- Versi ini memerlukan backend minimum `v0.6.1`.
- Customer ordering, Cashier, inventory/BOM aktif, dan reporting belum termasuk milestone ini.

## [0.2.0] - 2026-11-13

### Added

- Landing page publik Tumbass pada customer surface.
- Login tenant berbasis cookie, bootstrap session, refresh satu kali, logout, dan forced password change.
- Beranda tenant serta staff management Owner → Admin dan Admin → Cashier.
- Create, edit, disable/reactivate, reset password, dan reset PIN staf dengan loading, error, confirmation, serta cache invalidation.
- Sidebar tenant responsif dengan kartu putih di desktop dan drawer mobile.

### Changed

- Branding global Platform Admin menjadi Tumbass; Banyu Bening hanya dipakai sebagai nama tenant pilot dari API.
- Root route memilih landing, Platform Admin, atau tenant flow berdasarkan host context tervalidasi.
- Route prototype tenant `/dashboard`, `/inventory`, dan `/settings` sementara diarahkan ke `/app`.
- Query cache tenant di-namespace oleh hostname/tenant dan dibersihkan saat logout atau session berubah.

### Removed

- Label “Data simulasi” dari aplikasi aktif.
- Halaman fixture Platform Admin untuk daftar admin dan global audit log; route lama tetap redirect ke tenant management.

### Compatibility

- Ditujukan untuk backend `v0.6.0`.
- Customer surface masih berupa landing informasional; ordering QR belum menjadi flow frontend aktif.

## [0.1.1] - 2026-11-13

### Added

- Tenant management Platform Admin berbasis API nyata: list, summary, search, filter, pagination, detail, activity, create, edit, Owner management, reset credential, serta activate/deactivate.

### Changed

- Fixture tenant management diganti dengan TanStack Query dan kontrak OpenAPI backend.
- Mutation tenant menginvalidasi list, summary, detail, dan activity terkait.

## [0.1.0] - 2026-11-13

### Added

- Satu build React/Vite untuk public, Platform Admin, dan tenant hostname.
- Host-context bootstrap dan same-origin `/api` proxy untuk development serta production.
- Signed Vercel ingress yang mempertahankan original frontend hostname tanpa mempercayai header buatan client.

### Fixed

- Normalisasi response encoding pada proxy API production.

## [0.0.1] - 2026-11-12

### Added

- Fondasi React/Vite, TanStack Router, komponen UI, layout, dan design tokens.
- Prototype presentasional untuk Platform Admin, dashboard Owner, inventory/BOM, serta store settings.
- Katalog komponen dan fixture development untuk eksplorasi UI.

### Known limitations

- Sebagian besar flow pada versi ini masih prototype/fixture dan belum menjadi kontrak bisnis aktif.

[0.5.0]: https://github.com/d-arsya/dicoding-capstone-frontend/releases/tag/v0.5.0
[0.4.0]: https://github.com/d-arsya/dicoding-capstone-frontend/releases/tag/v0.4.0
[0.3.0]: https://github.com/d-arsya/dicoding-capstone-frontend/releases/tag/v0.3.0
[0.2.0]: https://github.com/d-arsya/dicoding-capstone-frontend/releases/tag/v0.2.0
[0.1.1]: https://github.com/d-arsya/dicoding-capstone-frontend/releases/tag/v0.1.1
[0.1.0]: https://github.com/d-arsya/dicoding-capstone-frontend/releases/tag/v0.1.0
[0.0.1]: https://github.com/d-arsya/dicoding-capstone-frontend/releases/tag/v0.0.1

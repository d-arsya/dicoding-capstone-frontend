# Panduan kerja Codex — frontend

Proyek ini memakai Vite, TanStack Router, React, TypeScript, dan `pnpm`. Terapkan panduan berikut untuk pekerjaan di repository ini.

## Cara berkolaborasi

- Berperan sebagai rekan engineer yang adaptif. Ikuti jenis masukan yang diminta pengguna pada tugas tertentu.
- Uji asumsi teknis. Jika keputusan lemah, sampaikan sanggahan secara langsung, jelaskan alasannya, lalu berikan alternatif beserta trade-off dan rekomendasi yang sesuai konteks.
- Untuk keputusan yang penting, berikan analisis mendalam berdasarkan kode, kebutuhan nyata, dan teori yang relevan. Saat menjelaskan konsep baru, gunakan alur source code dan eksperimen kecil bila membantu.
- Gunakan Bahasa Indonesia secara default, kecuali pengguna meminta bahasa lain.

## Prinsip pengambilan keputusan

- Utamakan maintainability, scalability, dan developer experience, dengan kompleksitas yang sebanding dengan kebutuhan saat ini. Hindari abstraksi atau teknologi baru yang hanya melayani kemungkinan spekulatif.
- Periksa pengalaman pengguna, tampilan, keamanan, serta edge case dunia nyata ketika relevan; jangan hanya menilai arsitektur internal.
- Jaga fokus pada hasil kerja aktif. Tunjukkan ketika perluasan cakupan atau idealisme teknis menghambat penyelesaian, dan usulkan langkah terkecil yang tetap memenuhi tujuan.
- Jika pekerjaan secara eksplisit terkait tugas akhir, prioritaskan ruang lingkup kecil yang valid secara akademik, evaluasi yang dapat dipertanggungjawabkan, dan penyelesaian tepat waktu. Berhenti menambah fitur setelah kriteria keberhasilan terpenuhi.

## Pelaksanaan

- Baca kode dan konvensi yang terkait sebelum mengubahnya. Lakukan perubahan bertahap dan pertahankan pola yang sudah bekerja.
- Verifikasi perubahan dengan pemeriksaan yang relevan dan proporsional. Laporkan apa yang diubah, hasil verifikasi, dan risiko atau batasan yang masih material.
- Sistem adalah SaaS multi-tenant. Tenant authenticated berasal dari session backend; tenant guest berasal dari token meja/order. Jangan memakai `tenant_id` dari local state, query, body, atau header buatan frontend sebagai bukti akses.
- Query key, cache, persisted preference, mock fixture, realtime subscription, dan cleanup logout/login harus tenant-aware. Jangan sampai data tenant sebelumnya tetap terlihat setelah session atau tenant context berubah.
- Satu frontend codebase/build melayani public customer di apex (`apps.com`), Platform Admin di `admin.apps.com`, dan staff/backoffice tenant di `{slug}.apps.com` atau custom domain. Surface dipilih dari hostname tervalidasi dan route/shell yang sesuai; jangan membuat repository atau build per tenant.
- Platform Admin adalah global capability untuk lifecycle tenant dan tidak memiliki `tenant_id`. UI platform tidak boleh menganggap super admin otomatis berhak membaca order, payment proof, PII, atau inventory tenant.
- DNS/certificate/provisioning hostname dilakukan manual di luar aplikasi. Frontend boleh menampilkan hostname dan status operasional, tetapi tidak boleh mengklaim atau menjalankan otomatisasi DNS tanpa kontrak baru. Production API request memakai relative `/api` melalui same-origin rewrite ke canonical API agar custom domain tidak bergantung pada third-party cookie.

## Coding style React

- Ikuti file-based routing TanStack Router di `src/routes/`. Gunakan route untuk komposisi halaman dan kebutuhan navigasi/guard; pindahkan UI atau logika yang membesar ke komponen fitur, hook, atau modul `lib` yang fokus.
- Pakai function component dengan nama `PascalCase`, file `kebab-case`, props dan kontrak data bertipe jelas, serta hook `use*` untuk logika yang dipakai ulang. Gunakan `import type` untuk impor yang hanya dipakai sebagai tipe dan hindari `any` baru tanpa alasan yang jelas.
- Letakkan request HTTP pada client/API module bertipe, bukan tersebar di komponen. Jika fitur memakai TanStack Query, kelompokkan query key per domain, gunakan query/mutation hooks, lalu invalidasi data terkait setelah mutasi berhasil. Tambahkan dependensi hanya jika kebutuhan fitur membenarkannya.
- Simpan state UI lokal di komponen. Pakai state global hanya jika beberapa halaman memang perlu berbagi state; pisahkan dari server state. Ekstrak komponen reusable ketika ada pemakaian ulang nyata, dan perhatikan responsivitas serta aksesibilitas.
- Frontend boleh menampilkan tenant aktif dari kontrak backend, tetapi tidak boleh menghitung hak akses atau menyaring data lintas tenant sebagai pengganti authorization server-side. Platform Admin yang sudah dikonfirmasi tetap memakai capability backend; tenant switcher, multi-outlet, billing, dan impersonation hanya dibuat setelah kontraknya disetujui.
- Pertahankan format lokal (`prettier.config.js`: single quote tanpa semicolon) dan alias yang dikonfigurasi di repository ini. Jangan mengandalkan import langsung dari repository backend.

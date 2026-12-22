# ARCHITECTURAL DECISIONS (ADR)
## Church Finance Intelligence Platform

---

## ADR 001: Pemilihan Arsitektur Modular Monolith
- **Status:** Diterima (*Accepted*)
- **Konteks:** Sistem membutuhkan keandalan tinggi, integritas finansial, serta kemudahan *deployment* lokal maupun self-hosted bagi gereja tanpa beban operasional infrastruktur rumit (microservices, Kubernetes).
- **Keputusan:** Menggunakan pola **Modular Monolith** berbasis Next.js App Router dan TypeScript strict mode. Domain dipisahkan secara logis di dalam `src/modules/`.
- **Konsekuensi:** Pengembangan lebih cepat, refactoring aman via TypeScript compile-time checks, performa tinggi, dan biaya infrastruktur minimal.

---

## ADR 002: PostgreSQL & Prisma dengan Tipe Data `Decimal(19, 2)`
- **Status:** Diterima (*Accepted*)
- **Konteks:** Angka nominal moneter tidak boleh mengalami masalah pembulatan *floating-point* JavaScript (`0.1 + 0.2 !== 0.3`).
- **Keputusan:** PostgreSQL dijadikan *Single Source of Truth*. Seluruh kolom saldo dan transaksi menggunakan tipe `Decimal(19, 2)`.
- **Konsekuensi:** Akurasi finansial terjamin hingga 2 desimal; kalkulasi debit dan kredit selalu tepat.

---

## ADR 003: Bahasa Indonesia sebagai Bahasa Pengguna Tunggal
- **Status:** Diterima (*Accepted*)
- **Konteks:** Platform digunakan oleh majelis gereja, bendahara, dan auditor di Indonesia.
- **Keputusan:** Seluruh antarmuka pengguna, navigasi, form, laporan, validasi, dan notifikasi wajib menggunakan istilah resmi Bahasa Indonesia. Kode internal dan identifier database tetap menggunakan Bahasa Inggris untuk keterbacaan teknis.

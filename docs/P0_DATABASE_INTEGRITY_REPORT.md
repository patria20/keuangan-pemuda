# P0 DATABASE INTEGRITY REPORT

**Tanggal:** 30 Desember 2026

- **Schema Prisma:** Valid (`prisma/schema.prisma`, `directUrl = env("DIRECT_URL")`).
- **Migrasi Aditif:** `prisma/migrations/20261222000000_pemuda_gmim_complete_schema/migration.sql` (non-destruktif, dilengkapi Supabase RLS deny-by-default).
- **Seed:** `prisma/seed.ts` idempoten (COA, Funds, Kas/Bank/E-Wallet, Kategori, Jadwal WITA, akun `OWNER`).
- **Presisi Moneter:** Seluruh kolom uang di Prisma memakai `Decimal(19, 2)`; seluruh repository di `src/repositories/` memakai `Prisma.Decimal`.
- **Integritas Transaksi:** Reversal counter-entry (zero hard delete), idempotency key deduplication, transfer antar-akun netral, tabungan anggota sebagai liabilitas (2101), dan persembahan ibadah terpisah dari kas operasional.
- **Status Uji DB Live:** `NOT VERIFIED` dari environment sandbox (koneksi keluar diblokir).

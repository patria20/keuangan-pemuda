# MILESTONE 2 — MIGRATION GUIDE
## Church Finance Intelligence Platform

Panduan pelaksanaan migrasi basis data dari Google Sheets / Excel legacy (`C:\CHURCH-FINANCE-AI`) menuju skema relasional PostgreSQL.

---

## 1. Skrip Migrasi DDL (Prisma Migrations)

File migrasi inisial tersimpan secara berversi pada:
`prisma/migrations/20261201000000_init/migration.sql`

Untuk menerapkan migrasi di lingkungan development:
```bash
npx prisma migrate dev --name init
```

Untuk menerapkan migrasi di lingkungan produksi:
```bash
npx prisma migrate deploy
```

---

## 2. Prosedur Seeding Idempoten

Skrip seeder terletak di `prisma/seed.ts` dan menggunakan fungsi `upsert` untuk seluruh data master:
- Parameter sistem `system_configs`
- Bagan Akun (COA 1101 s.d. 5401)
- 6 Pos Kelompok Dana (`funds`)
- Kas dan Rekening Bank (`cash_bank_accounts`)
- Kategori Pemasukan & Pengeluaran (`categories`)
- 8 Pengguna Awal dengan Password Hashed scrypt

Jalankan seed:
```bash
npx tsx prisma/seed.ts
```
*Catatan: Skrip aman dijalankan berkali-kali tanpa menduplikasi data atau merusak saldo.*

---

## 3. Pemetaan Skema Legacy ke PostgreSQL

| Tabel Legacy (Google Sheets v3.0.0) | Tabel Target PostgreSQL | Transformasi Khusus |
|:---|:---|:---|
| `ACCOUNTS` | `accounts` | Kolom saldo menjadi `Decimal(19, 2)`. |
| `CASH_BANK_ACCOUNTS` | `cash_bank_accounts` | Relasi FK ke `accounts.code`. |
| `FUNDS` | `funds` | Tipe dana dipetakan ke Enum `FundType`. |
| `CATEGORIES` | `categories` | Relasi FK ke `accounts.code`. |
| `USERS_ROLES` | `users` | Role dipetakan ke 8 Enum Role baru; password di-hash. |
| `TRANSACTION_BATCHES` | `transaction_batches` | Total debit & credit dihitung ulang untuk menjamin keseimbangan. |
| `TRANSACTIONS` | `transactions` | Foreign key `batchId`, `debitAccount`, `creditAccount`, `fundId`. |
| `AUDIT_LOG` | `audit_logs` | Sanitasi secret sebelum diimpor ke JSONB `audit_logs`. |

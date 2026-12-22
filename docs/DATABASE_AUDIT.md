# DATABASE AUDIT — PEMUDA GMIM FINANCE (v3.0)

**Tanggal Audit:** 22 Desember 2026  
**Skema Diperiksa:** `prisma/schema.prisma` (377 baris), `prisma/migrations/20261201000000_init/migration.sql` (239 baris), `src/lib/prisma.ts`.

---

## 1. Penggunaan Prisma Aktual di Kode Sumber

Pencarian rekursif `\bprisma\.[a-zA-Z\$]` di seluruh `src/` menghasilkan **hanya 3 baris nyata**:
1. `src/app/api/health/route.ts:13` -> `await prisma.$queryRaw\`SELECT 1\``
2. `src/app/api/sistem/route.ts:23` -> `await prisma.$queryRaw\`SELECT 1\``
3. `src/modules/audit/audit-logger.ts:100` -> `await prisma.auditLog.create(...)`

**Kesimpulan Kritis:** **0** modul bisnis (transaksi, saldo, anggota, iuran, tabungan, persembahan, fundraising, utang organisasi, utang internal, anggaran, Telegram draft, notifikasi, backup log, Google Sheets log) yang membaca/menulis ke PostgreSQL/Supabase melalui Prisma.

---

## 2. Drift antara `prisma/schema.prisma` dan `prisma/migrations/`

Hanya terdapat **1 file migrasi**: `prisma/migrations/20261201000000_init/migration.sql`.

Tabel yang **ada di `schema.prisma` tetapi TIDAK ADA di `migration.sql`**:
- `fundraising_activities` (`FundraisingActivity`)
- `fundraising_item_receivables` (`FundraisingItemReceivable`)
- `internal_owner_debts` (`InternalOwnerDebt`)
- `organization_payables` (`OrganizationPayable`)
- `data_change_history` (`DataChangeHistory`)

**Dampak:** Deployment `prisma migrate deploy` ke Supabase PostgreSQL akan gagal menyediakan 5 tabel tersebut.

---

## 3. Model yang Belum Ada di `prisma/schema.prisma`

Sesuai Master Prompt v3.0, tabel berikut belum didefinisikan:
1. `members` (`fullName`, `phoneNumber`, `joinedAt`, `isActive`, `notes` — tanpa email wajib dan tanpa kategori gereja lain).
2. `dues_programs` & `member_obligations` & `dues_payments` (termasuk `waiverAmount` untuk pembebasan sah).
3. `member_savings_transactions` (`DEPOSIT`, `WITHDRAWAL`, `runningBalance`, referensi `transactionId`).
4. `worship_offerings` (terpisah dari `transactions` & saldo kas Pemuda, dengan status penyerahan).
5. `fundraising_expenses` / relasi modal & pengeluaran per kegiatan fundraising.
6. `telegram_updates` (idempotency `update_id`) & `telegram_drafts` (payload OCR, confidence, status, owner action).
7. `notifications` & `schedule_configs` & `reminder_logs`.
8. `google_sync_logs` & `drive_archives`.
9. `backup_logs` (metadata, SHA-256, status verifikasi & restore test).
10. `closed_periods` (tutup buku periode).

---

## 4. Keamanan & Kebijakan Database

- **Row Level Security (RLS):** Tidak ada kebijakan RLS SQL di `prisma/migrations/`. Untuk Supabase PostgreSQL, semua tabel privat (khususnya `internal_owner_debts`, `audit_logs`, `sessions`, `users`) wajib mengaktifkan RLS.
- **Role Enum:** `enum Role` masih berisi 8 nilai enterprise (`SUPER_ADMIN`..`MEMBER`), perlu dievaluasi/disederhanakan untuk model `SINGLE OWNER`.
- **Koneksi `.env`:** `DATABASE_URL` terisi (128 karakter), namun integrasi belum diuji terhadap database live pada sesi audit ini.


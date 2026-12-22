# NEW PLATFORM MIGRATION STRATEGY
## Church Finance Intelligence Platform

---

## 1. Kebijakan Dasar Migrasi

1. **Preserve Legacy:** Direktori `C:\CHURCH-FINANCE-AI` dan Google Sheets eksisting **tidak diubah atau dihapus** selama masa transisi.
2. **No Blind Auto-Migration:** Data keuangan tidak boleh dimigrasi secara otomatis sebelum pemetaan skema, backup snapshot, dan skrip validasi selesai diuji.
3. **PostgreSQL sebagai Target Utama:** Seluruh data historis akan divalidasi terlebih dahulu sebelum masuk ke PostgreSQL melalui transaksi atomik.

---

## 2. Tahapan Migrasi Data (4 Fase)

### Fase 1: Ekspor & Backup Snapshot (Read-Only)
- Mengambil ekspor penuh dari Google Sheets / `CHURCH_FINANCE_AI_DATABASE_TEMPLATE.xlsx` dalam format JSON/CSV dengan timestamp dan checksum SHA-256.
- Menyimpan arsip snapshot di direktori backup terisolasi.

### Fase 2: Pemetaan & Transformasi Skema (`Schema.gs` v3.0.0 → Prisma)
- **Master Data:** `USERS_ROLES` (pemetaan role legacy ke 9 role baru), `ACCOUNTS` (COA), `CASH_BANK_ACCOUNTS`, `FUNDS`, `CATEGORIES`, `PAYMENT_METHODS`, `PERIODS`, `MEMBERS`.
- **Transaksi & Saldo:** `TRANSACTION_BATCHES`, `TRANSACTIONS`, `APPROVAL_QUEUE`, `MEMBER_SAVINGS`, `RECONCILIATION_LOG`.
- **Perencanaan & Lainnya:** `BUDGETS`, `ALLOCATIONS`, `OBLIGATIONS`, `PLANS`, `AUDIT_LOG`.
- **Konversi Tipe:** Semua nilai nominal dikonversi ke `Decimal(19, 2)`, tanggal ke ISO-8601 zona waktu `Asia/Jakarta` (WIB).

### Fase 3: Dry-Run & Verifikasi Integritas Akuntansi
Menjalankan skrip migrasi pada database PostgreSQL staging/lokal dan memverifikasi:
1. Jumlah baris per entitas cocok antara sumber dan target.
2. Keseimbangan neraca saldo: $\sum \text{Debit} - \sum \text{Kredit} = 0$.
3. Total saldo `CASH_BANK_ACCOUNTS` dan `FUNDS` di PostgreSQL sama persis dengan Google Sheets.
4. Total saldo `MEMBER_SAVINGS` cocok dengan saldo akun liabilitas `2101`.

### Fase 4: Cutover & Parallel Run
- Mengoperasikan sistem baru secara paralel (*read-only verification*) selama periode uji coba yang disepakati pengurus.
- Setelah ditandatangani Bendahara & Auditor, Google Sheets beralih fungsi menjadi target ekspor/sinkronisasi satu arah, dan webhook Telegram diarahkan ke endpoint platform baru.

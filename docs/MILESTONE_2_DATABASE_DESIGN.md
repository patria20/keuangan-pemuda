# MILESTONE 2 — DATABASE DESIGN
## Church Finance Intelligence Platform

**Versi:** `2.0.0`  
**Target Basis Data:** PostgreSQL 16+ via Prisma ORM  
**Prinsip Desain:** Integritas Relasional, Presisi Moneter `Decimal(19, 2)`, Transaksi Atomik ACID, *Zero Hard Delete*, dan Isolasi Data Aktual vs Rencana vs Simulasi.

---

## 1. Diagram Relasi Entitas Utama (ERD)

```
+--------------------+            +-----------------------+
|      accounts      | 1        * |  cash_bank_accounts   |
|--------------------|------------|-----------------------|
| PK  code           |            | PK  id                |
|     name           |            | FK  account_code      |
|     category       |            |     bank_name         |
|     normal_balance |            |     current_balance   |
+--------------------+            +-----------------------+
          │ 1                                 │ 1
          │                                   │
          │ *                                 │ *
+--------------------+            +-----------------------+
|     categories     |            |     transactions      |
|--------------------|            |-----------------------|
| PK  id             |            | PK  id                |
|     name           |            | FK  batch_id          |
|     type           |            | FK  debit_account_code|
| FK  account_code   |            | FK  credit_account_cod|
+--------------------+            | FK  cash_bank_id      |
          │ 1                     | FK  fund_id           |
          │                       |     amount (Decimal)  |
          │ *                     |     is_reversed       |
+--------------------+            +-----------------------+
|      budgets       |                        │ *
|--------------------|                        │
| PK  id             |                        │ 1
| FK  category_id    |            +-----------------------+
| FK  fund_id        |            |  transaction_batches  |
|     period         |            |-----------------------|
|     planned_amount |            | PK  id                |
|     approved_amount|            |     total_debit       |
+--------------------+            |     total_credit      |
          │ *                     |     is_balanced       |
          │                       | UK  idempotency_key   |
          │ 1                     +-----------------------+
+--------------------+
|       funds        |
|--------------------|
| PK  id             |
|     name           |
|     type           |
|     current_balance|
+--------------------+
```

---

## 2. Struktur Tabel & Penjelasan Domain

### A. Master Finansial
1. **`accounts` (Bagan Akun / Chart of Accounts)**:
   - Menyimpan seluruh kode akun standar ISAK 35 (Golongan 1 Aset, 2 Liabilitas, 3 Ekuitas, 4 Pendapatan, 5 Beban).
   - Menetapkan saldo normal (`DEBIT` atau `CREDIT`).
2. **`funds` (Pos Kelompok Dana Gereja)**:
   - Memisahkan 6 kelompok dana:
     - `FND-GEN`: Dana Bebas / Kas Umum (`UNRESTRICTED`)
     - `FND-OPS`: Dana Operasional (`UNRESTRICTED`)
     - `FND-BLD`: Dana Pembangunan (`RESTRICTED_TEMPORARY`)
     - `FND-DIA`: Dana Diakonia & Sosial (`RESTRICTED_TEMPORARY`)
     - `FND-ACT`: Dana Kegiatan & Program (`RESTRICTED_TEMPORARY`)
     - `FND-MBR`: Dana Anggota / Titipan Tabungan (`RESTRICTED_PERMANENT` / Custodial)
   - Pembatasan saldo non-negatif ditegakkan pada tingkat mesin finansial.
3. **`cash_bank_accounts` (Kas Fisik & Rekening Bank)**:
   - Terhubung dengan akun aset di COA (`1101` Kas Kecil, `1102` BCA, `1103` Mandiri, `1104` QRIS).
4. **`categories` (Kategori Finansial)**:
   - Klasifikasi operasional untuk anggaran dan pelaporan (INCOME, EXPENSE, TRANSFER).

### B. Transaksi & Integritas Jurnal
1. **`transaction_batches`**:
   - Header jurnal transaksi berpasangan (*Double-Entry*).
   - Menjamin idempoten (`idempotency_key`) untuk mencegah duplikasi submission.
   - Kolom `is_balanced` memastikan `total_debit == total_credit`.
2. **`transactions`**:
   - Detail pergerakan dana riil.
   - Menggunakan `Decimal(19, 2)` untuk menghindari galat pembulatan floating-point.
   - Mekanisme koreksi: `is_reversed=true`, mencatat `reversal_tx_id` dan `reversal_reason`. Dilarang melakukan *hard delete*.

### C. Keamanan & Audit
1. **`users` & `sessions`**:
   - Autentikasi aman berbasis scrypt, token sesi 64-karakter hex, lockout policy.
2. **`audit_logs`**:
   - Catatan forensik *append-only*.
   - Menyimpan `previous_state` dan `new_state` yang telah disanitasi dari password/secret.

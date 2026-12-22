# NEW PLATFORM ARCHITECTURE
## Church Finance Intelligence Platform

**Versi:** `1.0.0-draft` (Milestone 0)  
**Pola Arsitektur:** Modular Monolith (Next.js App Router + TypeScript + PostgreSQL + Prisma)

---

## 1. Prinsip Arsitektur Utama

1. **Modular Monolith Terstruktur:** Menghindari kompleksitas *microservices*, Redis, atau Kubernetes yang belum dibutuhkan. Seluruh domain dipisahkan secara logis di dalam satu repositori yang mudah di-deploy dan dirawat.
2. **PostgreSQL sebagai Single Source of Truth:** Semua transaksi aktual, anggaran, audit trail, simulasi, dan pengguna disimpan di PostgreSQL dengan integritas referensial penuh dan tipe data `DECIMAL(19, 2)` untuk nilai moneter.
3. **Pemisahan Tegas Lapisan Aplikasi:**
   - **Presentation (`src/app`, `src/components`)**: UI React/Next.js responsif, bebas dari logika bisnis/akuntansi langsung.
   - **API / Server Actions (`src/app/api`, `src/server`)**: Validasi Zod, autentikasi sesi, otorisasi RBAC, dan rate limiting.
   - **Domain Modules (`src/modules/*`)**: Berisi `domain/`, `service/`, `repository/`, `validation/`, `types/`, dan `ui/` untuk setiap domain bisnis.
   - **Infrastructure (`src/lib`, `prisma/`)**: Koneksi Prisma, structured logger, job queue berbasis PostgreSQL, dan adaptor eksternal (Telegram, Google Sheets, Ollama).
4. **Isolasi Data:** Data aktual (`transactions`), anggaran (`budgets`), simulasi (`simulations`), dan proyeksi (`forecasts`) dipisahkan pada level tabel dan layanan agar tidak pernah tercampur.

---

## 2. Struktur Direktori Target

```text
c:\CHURCH FINANCE INTELLIGENCE PLATFORM\
├── prisma/
│   ├── schema.prisma          # Skema relasional PostgreSQL
│   ├── migrations/            # Migrasi berversi
│   └── seed.ts                # Data awal (COA, Pos Dana, Role, Admin)
├── src/
│   ├── app/                   # Next.js App Router (pages, layouts, API routes)
│   ├── components/            # Komponen UI reusable (shadcn/ui, charts, tables)
│   ├── modules/               # Domain-driven modules:
│   │   ├── auth/              # Autentikasi, sesi, RBAC, lockout
│   │   ├── accounting/        # Mesin jurnal double-entry, COA, validasi kaidah emas
│   │   ├── transactions/      # Pemasukan, pengeluaran, transfer, approval, reversal
│   │   ├── treasury/          # Kas & rekening bank, pos dana, rekonsiliasi
│   │   ├── members/           # Data jemaat, tabungan (liabilitas), iuran, kewajiban
│   │   ├── activities/        # Kegiatan, program, pengajuan dana
│   │   ├── budgeting/         # Anggaran tahunan/bulanan, alokasi, varians
│   │   ├── intelligence/      # Simulation center, what-if, forecast, risk engine
│   │   ├── reporting/         # 27 jenis laporan + ekspor CSV/XLSX/PDF
│   │   ├── audit/             # Append-only forensic audit log & viewer
│   │   ├── automation/        # Job queue PostgreSQL, scheduler, alert rules
│   │   ├── integrations/      # Telegram Bot, Google Sheets export/sync, Ollama AI
│   │   └── backup/            # Backup DB, verifikasi checksum, restore runbook
│   ├── server/                # Middleware auth, error handler, logger
│   ├── lib/                   # Utilitas format Rupiah, tanggal WIB, Prisma client
│   ├── hooks/                 # React hooks
│   ├── types/                 # Shared TypeScript types
│   └── config/                # Konstanta aplikasi, navigasi, feature flags
├── tests/                     # Vitest (unit/integration/financial) & Playwright (E2E)
├── docs/                      # Dokumentasi arsitektur, keamanan, DB, dan QA
├── docker-compose.yml         # PostgreSQL lokal untuk development
└── .env.example               # Template environment variables
```

---

## 3. Alur Eksekusi Transaksi Keuangan

1. Pengguna mengirim permintaan melalui Web UI atau Telegram Bot (terautentikasi).
2. API Layer memvalidasi payload dengan **Zod** dan memverifikasi izin **RBAC** di sisi server.
3. Domain Service memeriksa **idempotency key**, status **periode keuangan** (`OPEN`), dan **8 Kaidah Emas Akuntansi** (termasuk kecukupan saldo dana terikat).
4. Repository menjalankan **PostgreSQL `$transaction`** secara atomik: membuat `TransactionBatch`, baris `Transaction` (Debit/Kredit seimbang), memperbarui saldo `CashBankAccount` dan `Fund`, serta menulis catatan **AuditLog** *append-only*.
5. Jika nominal melewati batas persetujuan, status menjadi `PENDING_APPROVAL` dan antrean notifikasi mengirim alert ke peran penyetuju (`APPROVER` / `TREASURER` / `PASTOR`).

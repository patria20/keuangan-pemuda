# MIGRATION DISCOVERY REPORT
## Church Finance Intelligence Platform — Milestone 0

**Tanggal Inspeksi:** 1 Desember 2026  
**Direktori Platform Baru (Workspace Aktif):** `c:\CHURCH FINANCE INTELLIGENCE PLATFORM`  
**Direktori Proyek Legacy (Sumber Inspeksi):** `C:\CHURCH-FINANCE-AI`  
**Status:** `VERIFIED` (Inspeksi Read-Only selesai tanpa modifikasi destruktif)

---

## 1. Ringkasan Eksekutif

Inspeksi menyeluruh terhadap lingkungan kerja menemukan dua hal penting:
1. **Workspace aktif (`c:\CHURCH FINANCE INTELLIGENCE PLATFORM`)** saat ini kosong dan siap menjadi rumah bagi platform enterprise baru berbasis **Next.js (App Router) + TypeScript + PostgreSQL + Prisma**.
2. **Direktori legacy (`C:\CHURCH-FINANCE-AI`)** berisi implementasi lengkap berbasis **Google Apps Script (GAS) + Google Sheets + Telegram Bot + Google Drive + Excel Template**. Proyek legacy ini tidak boleh dihapus dan akan dijaga tetap utuh selama proses migrasi bertahap.

Platform baru akan dibangun secara independen menggunakan PostgreSQL sebagai *Single Source of Truth*, sambil mempertahankan kompatibilitas penuh terhadap aturan akuntansi (8 Kaidah Emas / ISAK 35), bagan akun (COA), peran RBAC, serta menyediakan jalur migrasi data yang aman dan tervalidasi dari Google Sheets / Excel.

---

## 2. Inventaris File Legacy (`C:\CHURCH-FINANCE-AI`)

### 2.1. Google Apps Script Backend & Web UI (`apps-script/`)
- **Core & Konfigurasi:** `Config.gs`, `Utils.gs`, `Validation.gs`, `Main.gs`, `SystemSettingsService.gs`
- **Database & Integritas:** `Schema.gs` (v3.0.0), `Database.gs`, `DatabaseIntegrity.gs`, `DatabaseMigration.gs`, `Backup.gs`
- **Akuntansi & Transaksi:** `Accounting.gs`, `TransactionService.gs`, `Audit.gs`
- **Keamanan & Autentikasi:** `Auth.gs` (RBAC 6 peran, Telegram Whitelist, Web OTP 6-digit TTL 5 menit, Web Session TTL 6 jam)
- **Modul Fungsional:** `DashboardService.gs`, `ChurchModulesService.gs`, `MemberService.gs`, `SimulationAndAnalysisService.gs`, `FinancialReportingService.gs`, `Reports.gs`, `SpreadsheetCenter.gs`
- **Integrasi Eksternal:** `Telegram.gs` (Bot API + simpan bukti ke Google Drive), `AIAdvisor.gs` (Gemini API opsional + regex parser offline)
- **Frontend HTMLService:** `Index.html`, `Styles.html`, `Components.html`, `Scripts.html`, `Transaction.html`, `ChurchModules.html`, `Dashboard.html` (arsip)

### 2.2. Database Template & Generator
- `database/CHURCH_FINANCE_AI_DATABASE_TEMPLATE.xlsx`
- `generate_template.js`

### 2.3. Automated Test Suites (`tests/`)
- `tests/database_tests.js`
- `tests/dashboard_tests.js`
- `tests/transaction_tests.js`
- `tests/all_modules_tests.js`
- `tests/milestone_e_tests.js`
- `tests/spreadsheet_center_tests.js`

### 2.4. Dokumentasi Legacy (`docs/` & Root)
- `README.md`, `PROJECT_REQUIREMENTS.md`, `DEVELOPMENT_ROADMAP.md`
- `docs/ACCOUNTING_RULES.md`, `docs/DATABASE_BLUEPRINT.md`, `docs/DATABASE_SCHEMA_FINAL.md`, `docs/SECURITY_POLICY.md`, `docs/SYSTEM_ARCHITECTURE.md`
- Laporan milestone A–E (`MILESTONE_B_*` hingga `MILESTONE_E_*`) dan `MASTER_TEST_REPORT.md`

---

## 3. Arsitektur & Logika Akuntansi Eksisting

### 3.1. Arsitektur Legacy
- **Runtime:** Google Apps Script (pola modul IIFE).
- **Penyimpanan:** Google Sheets (`Schema.gs` v3.0.0) dengan `LockService` (`Database.withLock`) untuk mencegah race condition.
- **UI:** HTMLService (single-page shell dark-navy) + Telegram Bot Webhook (`doPost`).
- **Arsip & Backup:** Google Drive (`DriveApp`).

### 3.2. Logika Akuntansi (8 Kaidah Emas — Wajib Dipertahankan)
Dari `docs/ACCOUNTING_RULES.md` dan `apps-script/Accounting.gs`:
1. **Tabungan Anggota = Liabilitas (`2101`)**, bukan pendapatan gereja.
2. **Transfer Antar Kas/Bank = Netral**, tidak memengaruhi pendapatan atau beban.
3. **Pelunasan Pokok Hutang = Penurunan Liabilitas**, bukan beban operasional.
4. **Janji Iman / Komitmen Donasi = Non-Kas**, hanya dicatat sebagai kas masuk saat dana riil diterima.
5. **Pemisahan Dana Terikat (`RESTRICTED`)** dari Dana Umum (`FND-GEN`), dengan validasi saldo non-negatif.
6. **Traceability Penuh:** Setiap transaksi wajib memiliki `TX_ID`, tanggal, pembuat, penyetujui, `FUND_ID`, `ACCOUNT_CODE`, dan tautan bukti.
7. **Zero Hard Delete:** Koreksi transaksi posted wajib melalui mekanisme *Void / Reversal* (`IS_REVERSED`, `REVERSAL_TX_ID`, `REVERSAL_REASON`).
8. **AI Strictly Read-Only:** AI hanya membaca data agregat (tanpa PII jemaat) dan tidak boleh menulis/menyetujui transaksi.

### 3.3. Bagan Akun (COA) Standar
- **1xxx Aset:** `1101` Kas Kecil, `1102` Bank BCA Operasional, `1103` Bank Mandiri Pembangunan, `1104` QRIS/Dompet Digital, `1105` Deposito Cadangan Abadi, `1201` Piutang Uang Muka.
- **2xxx Liabilitas:** `2101` Titipan Tabungan Jemaat, `2102` Hutang Vendor, `2103` Titipan Iuran Komisi.
- **3xxx Aset Neto:** `3101` Tidak Terikat, `3201` Terikat Pembangunan, `3202` Terikat Diakonia, `3301` Terikat Permanen.
- **4xxx Pendapatan:** `4101` Kolekte Umum, `4102` Perpuluhan, `4103` Syukur/Sulung, `4104` Sekolah Minggu, `4201` Donasi Pembangunan, `4202` Donasi Diakonia, `4301` Bunga Bank.
- **5xxx Beban:** `5101`–`5401` (Honorarium, Tunjangan, Utilitas, Konsumsi, Perjamuan, Multimedia, Pemeliharaan, Diakonia, Misi, Admin Bank).

---

## 4. Celah, Inkonsistensi & Risiko Migrasi

### 4.1. Keterbatasan Arsitektur Legacy
1. **Skalabilitas Google Sheets:** Google Sheets memiliki batas performa dan concurrency pada puluhan/ratusan ribu baris transaksi serta tidak memiliki relasi FK/check constraint tingkat database sejati.
2. **Tipe Data Moneter:** JavaScript `Number` (floating point) di GAS berisiko pembulatan jika tidak ditangani dengan presisi desimal/integer di PostgreSQL (`DECIMAL(19, 2)` / `Numeric`).
3. **Autentikasi Web:** Bergantung sepenuhnya pada Telegram OTP tanpa password lokal/session management standar enterprise, sehingga jika Telegram terganggu, akses web ikut terblokir.
4. **Ketergantungan Layanan Cloud Google:** Eksekusi GAS dibatasi kuota harian Google (6 menit/eksekusi, kuota UrlFetchApp & DriveApp).
5. **AI Vendor Lock-in:** `AIAdvisor.gs` hanya mendukung Gemini API cloud; platform baru memprioritaskan AI lokal opsional (Ollama) dengan tetap menjaga fallback deterministik.

### 4.2. Risiko Migrasi & Mitigasi
| Risiko | Dampak | Mitigasi Wajib |
|---|---|---|
| Kehilangan / korup data historis | Integritas laporan keuangan rusak | Snapshot backup penuh sebelum migrasi; migrasi read-only dengan validasi checksum & neraca saldo ($\sum D - \sum K = 0$). |
| Perbedaan skema kolom (v2.0.0 vs v3.0.0) | Kegagalan mapping kolom saat impor | Pemetaan eksplisit per kolom dengan skrip validasi Zod sebelum `INSERT` ke PostgreSQL. |
| Kebocoran data sensitif jemaat (PII) | Pelanggaran privasi jemaat | Enkripsi saat transit, kontrol RBAC ketat, dan *redaction* PII sebelum data dikirim ke AI. |
| Gangguan operasional gereja saat transisi | Bendahara tidak bisa mencatat transaksi | Strategi *parallel run* sementara hingga seluruh fitur inti terverifikasi. |

---

## 5. Keputusan Reusability & Strategi Komponen

| Komponen Legacy | Keputusan | Alasan |
|---|---|---|
| **8 Kaidah Emas Akuntansi & COA** | **REUSE / PERTAHANKAN** | Sudah sesuai prinsip ISAK 35 dan teruji di modul akuntansi. |
| **Struktur 32 Entitas Data (`Schema.gs`)** | **MIGRATE & NORMALISASI** | Diterjemahkan ke skema relasional PostgreSQL + Prisma dengan FK, indeks, dan tipe `Decimal`. |
| **Logika GAS (`Accounting.gs`, dll.)** | **REWRITE** | Ditulis ulang dalam TypeScript modular (`src/modules/`) dengan transaksi atomik Prisma & validasi Zod. |
| **HTMLService UI (`Index.html`, dll.)** | **REWRITE** | Dibangun ulang dengan Next.js App Router, Tailwind CSS, shadcn/ui, dan Recharts. |
| **Telegram Bot (`Telegram.gs`)** | **MIGRATE / REWRITE** | Diintegrasikan sebagai modul webhook Next.js + antrean notifikasi berbasis PostgreSQL. |
| **Google Sheets** | **RETIRE AS PRIMARY DB → KEEP AS EXPORT/SYNC LAYER** | PostgreSQL menjadi *Primary Source of Truth*; Google Sheets menjadi lapisan ekspor/laporan terstruktur. |
| **Google Apps Script Runtime** | **RETIRE LATER** | Dipensiunkan setelah seluruh milestone produksi terverifikasi. |

---

## 6. Kesiapan Lingkungan Lokal (Terverifikasi)

Berdasarkan pemeriksaan terminal pada `1 Desember 2026`:
- **Node.js:** `v24.22.1` (Tersedia)
- **npm:** `11.19.1` (Gunakan `npm.cmd` di PowerShell jika execution policy membatasi `.ps1`)
- **Git:** `2.54.0.windows.1` (Tersedia)
- **Docker:** `29.2.1` (Tersedia — siap untuk container PostgreSQL lokal via Docker Compose)

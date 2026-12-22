# MASTER IMPLEMENTATION ROADMAP
## Church Finance Intelligence Platform

**Tanggal Penyusunan:** 06 Desember 2026  
**Target:** Transformasi menyeluruh dari fondasi parsial Milestone 1–5 menjadi platform enterprise lengkap dengan seluruh 10 grup modul (A–J) berfungsi nyata, teruji, dan terverifikasi.

---

## Prinsip Arsitektur Pelaksanaan

1. **Unified Financial Data Hub (Dual-Mode Persistence)**:
   - Seluruh service domain (Transactions, Cash/Bank, Funds, Accounting/COA/Journal, Members, Programs, Budgets, Audit, Notifications, Governance) membaca & menulis ke **Unified Store** yang sinkron antar-halaman dan mendukung transaksi Prisma PostgreSQL ketika database aktif.
   - Setiap angka pada Dashboard, Buku Besar, Neraca Saldo, dan Laporan berasal dari satu sumber kebenaran (*Single Source of Truth* — "Prove the Number").
2. **Keamanan Backend & RBAC Server-Side**:
   - Autentikasi sesi resmi (`/api/auth/login`, `/api/auth/logout`, `/api/auth/me`) dengan signed HttpOnly cookie, password verification (`scrypt`), rate limiting, audit trail, dan pemeriksaan `assertPermission` di setiap API endpoint.
3. **Design System & Visualisasi Enterprise**:
   - Migrasi terukur ke palet `#10182B`, `#172A45`, `#FFFFFF`, `#F4F7FA`, `#19B99A`, `#F2B544`, `#F15B78`, `#8290A8`, `#E3E9F0` dengan **Light & Dark Mode** konsisten dan font **Inter**.
   - Penerapan kerangka visualisasi *The Frame*, *KPI Scorecard*, *Visualization Dictionary*, dan *Prove the Number*.

---

## Tahapan Eksekusi Terurut (Milestone 3–16)

### Tahap 1 — Enterprise Design System, AppShell & Auth Layer (M3 Upgrade + Security Auth)
- **Files**: `src/app/globals.css`, `src/app/layout.tsx`, `tailwind.config.ts`, `src/components/layout/{AppShell,Sidebar,Header}.tsx`, `src/components/ui/*`, `src/modules/auth/*`, `src/app/api/auth/*`, `src/app/login/page.tsx`, `src/app/transaksi/layout.tsx`.
- **Target**: Theme switcher Light/Dark bekerja menyeluruh, Header punya Global Search & Notification Center fungsional, Auth login/session/RBAC aktif di API & UI, `AppShell` membungkus seluruh rute aplikasi secara seragam.

### Tahap 2 — Unified Financial Store & Transaction Engine Integration (M5 Completion)
- **Files**: `src/modules/finance/unified-ledger.ts` (atau repository terintegrasi), `src/modules/transactions/*`, `src/app/api/transactions/**`, `src/app/transaksi/**`.
- **Target**: Menghapus data dummy terisolasi & `setTimeout` palsu pada form pemasukan, pengeluaran, transfer, persetujuan, dan pusat transaksi. Semua aksi langsung memanggil API, memperbarui saldo Kas/Bank & Pos Dana, membuat jurnal double-entry, dan mencatat AuditLog + Notifikasi. Menambahkan halaman `/transaksi/jurnal` (Jurnal Umum & Buku Besar batch).

### Tahap 3 — Executive Financial Dashboard Upgrade (M4 Upgrade)
- **Files**: `src/modules/dashboard/dashboard-service.ts`, `src/app/api/dashboard/route.ts`, `src/app/dashboard/**`, `src/components/dashboard/**`.
- **Target**: 6 KPI Scorecards dengan sparkline, perbandingan MoM, status target & tooltip; Custom Date Range filter; grafik komposisi pemasukan, pengeluaran per kategori, saldo rekening, kinerja dana, panel Financial Intelligence, dan tabel transaksi terbaru interaktif; plus halaman `/dashboard/analisis` dan `/dashboard/kondisi`.

### Tahap 4 — Keuangan Gereja & Akuntansi Lengkap (M6)
- **Files**: `src/modules/accounting/*`, `src/app/api/keuangan/**`, `src/app/keuangan/**`.
- **Target**: Halaman fungsional penuh untuk `/keuangan/kas-bank` (termasuk Rekonsiliasi Bank), `/keuangan/dana-terikat`, `/keuangan/dana-operasional` (termasuk COA), `/keuangan/persembahan`, `/keuangan/pencarian-dana`.

### Tahap 5 — Keuangan Anggota & Program Kegiatan (M7)
- **Files**: `src/modules/members/*`, `src/modules/programs/*`, `src/app/api/anggota/**`, `src/app/api/kegiatan/**`, `src/app/anggota/**`, `src/app/kegiatan/**`.
- **Target**: Manajemen jemaat, Tabungan Anggota (wajib Akun Liabilitas 2101), Iuran Pemuda (2103), Kewajiban & Riwayat Pembayaran; serta Daftar Kegiatan, Anggaran Kegiatan, Realisasi, dan LPJ Panitia.

### Tahap 6 — Perencanaan Anggaran & Simulation / Financial Intelligence Engine (M8–M9)
- **Files**: `src/modules/budgets/*`, `src/modules/intelligence/*`, `src/app/api/perencanaan/**`, `src/app/api/intelligence/**`, `src/app/perencanaan/**`, `src/app/intelligence/**`.
- **Target**: Budget Planning & Variance Engine (Tahunan, Bulanan, Alokasi Dana, Rencana Pengeluaran, Kebutuhan Keuangan); Simulation & What-If Engine (waterfall, sensitivity, scenario save & compare tanpa menyentuh ledger aktual), Forecasting 3/6/12 bulan dengan confidence interval, Risk & Early Warning Score, serta AI Financial Advisor (deterministic analytics + optional local Ollama dengan transparansi sumber data & keterbatasan).

### Tahap 7 — Reporting, Audit Trail, Google Sheets & Otomasi (M10–M13)
- **Files**: `src/modules/reports/*`, `src/modules/integrations/*`, `src/modules/automation/*`, `src/app/api/laporan/**`, `src/app/api/otomasi/**`, `src/app/laporan/**`, `src/app/otomasi/**`.
- **Target**: Seluruh 10 halaman `/laporan/*` (Pemasukan, Pengeluaran, Arus Kas, Aktivitas ISAK 35, Neraca Saldo, Buku Besar, Dana Terikat, Tabungan Anggota, Anggaran, Audit Trail) dengan ekspor CSV/Excel-XML/Print-PDF. Integrasi Google Sheets 24-sheet Indonesian workbook generator/exporter & sync validation log. Telegram Bot webhook/command engine & Notification center. Scheduled report rules & automation logs.

### Tahap 8 — System Governance, Backup & Disaster Recovery, Hardening & QA (M14–M16)
- **Files**: `src/modules/governance/*`, `src/app/api/sistem/**`, `src/app/sistem/**`, `prisma/schema.prisma`, `next.config.js`, `tests/**`, `docs/MASTER_*.md`.
- **Target**: Halaman `/sistem/pengguna`, `/sistem/hak-akses`, `/sistem/pengaturan-gereja` (termasuk Closed-Period Protection), `/sistem/database`, `/sistem/backup-restore` (SHA-256 verification & restore dry-run test), `/sistem/monitoring`. Security headers + CSP + test suite komprehensif (unit, integration, RBAC, accounting integrity, API routes, responsive & build verification).

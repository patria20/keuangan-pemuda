# MASTER CHANGELOG
## Church Finance Intelligence Platform

Semua perubahan tercatat secara berurutan dan terverifikasi.

---

### [Milestone 5] - 2026-12-01
### Added
- **Core Transaction Engine**:
  - `TransactionService`: Modular transaction lifecycle management (record income, expense, transfer, reversal, and summaries).
  - `JournalService`: Double-entry balanced journal builder (Debit == Credit strict invariant) for Income, Expense, Transfer, and Reversal.
  - `ApprovalService`: Tiered workflow evaluation (Tier 1 Auto <500k, Tier 2 Treasurer 500k-5m, Tier 3 Pastor >5m) + Two-Person Rule.
  - `ReversalService`: Counter-entry generator implementing Zero Hard Delete.
  - `CashBankService`: Liquidity checks, restricted vs unrestricted fund validation, asset account mutations.
  - `AttachmentService`: Safe extension whitelisting, 5MB limit, and path traversal protection.
  - `AuditIntegrationService`: Immutable audit event persistence with sanitized state.
  - `FinancialEventService`: In-memory reactive event bus for Large Transactions (>= 10m), Reversals, Approvals, and Anomaly alerts.
- **REST API Routes (App Router)**:
  - `GET /api/transactions` & `POST /api/transactions` (Protected by RBAC `VIEW_TRANSACTIONS`, `CREATE_INCOME`, `CREATE_EXPENSE_DRAFT`, `TRANSFER_CASH_BANK`).
  - `GET /api/transactions/approvals` & `POST /api/transactions/approvals` (Enforces Two-Person Rule and tier authority).
  - `POST /api/transactions/reversals` (Counter-entry creation with audit trail).
- **Enterprise UI Components & Pages**:
  - `Pusat Transaksi` (`/transaksi`): Command Center with net KPI summary cards, interactive `TransactionFlowChart` (Recharts AreaChart), global search, multi-filter bar, server-side pagination, CSV export, `TransactionDetailModal` with full double-entry ledger lines, and `ReversalModal`.
  - `Form Pemasukan` (`/transaksi/pemasukan`): Full validation, auto-approval, auto ID, formatted currency input.
  - `Form Pengeluaran` (`/transaksi/pengeluaran`): Interactive approval tier indicator (Tier 1/2/3), liquidity validation, payee details.
  - `Form Transfer Dana` (`/transaksi/transfer`): Asset-to-asset transfer form with fee calculation, zero impact on P&L.
  - `Antrean Persetujuan` (`/transaksi/persetujuan`): Real-time approval/rejection queue with mandatory reason dialog.
- **Automated Test Suites**:
  - `tests/transaction-engine.test.ts` (34 tests): Double-entry balance, tier evaluation, Two-Person Rule, idempotency, reversal summary neutrality.
  - `tests/modular-services.test.ts` (10 tests): CashBankService liquidity, ReversalService eligibility & counter-entry balance, Audit integration.
- **Documentation**:
  - `MILESTONE_5_AUDIT.md`, `MILESTONE_5_ARCHITECTURE.md`, `MILESTONE_5_API_REFERENCE.md`, `MILESTONE_5_FINANCIAL_RULES.md`, `MILESTONE_5_SECURITY_REPORT.md`, `MILESTONE_5_TEST_REPORT.md`, `MILESTONE_5_IMPLEMENTATION_REPORT.md`.

## [Milestone 4] - 2026-12-01
#### Ditambahkan:
- **Server Data Access Layer (`DashboardService`):**
  - Kalkulasi Pemasukan (`INCOME`), Pengeluaran (`EXPENSE`), Surplus/Defisit, dan Total Saldo Kas/Bank.
  - Penegakan kaidah akuntansi: Netralitas transfer kas, tabungan anggota sebagai liabilitas kustodian (Akun 2101), dan eksklusi transaksi reversal.
  - Perhitungan perbandingan periode berjalan terhadap periode sebelumnya (Month-over-Month diff).
- **Komponen Visualisasi Recharts:**
  - `TrendChart.tsx`: AreaChart interaktif arus kas harian/berkala (Pemasukan vs Pengeluaran).
  - `ExpenseCategoryChart.tsx`: Horizontal BarChart alokasi belanja per kategori dengan persentase.
  - `BudgetComparisonWidget.tsx`: Widget pemantauan serapan anggaran belanja vs plafon pagu (Aman, Waspada, Over).
  - `InsightsPanel.tsx`: Panel analisis finansial deterministik dengan badge prioritas (HIGH, MEDIUM, LOW) dan rekomendasi tindakan.
- **Filter Multi-Dimensi:**
  - `DashboardFilter.tsx`: Filter Periode (`THIS_MONTH`, `LAST_MONTH`, `LAST_7_DAYS`, `TODAY`, `THIS_YEAR`, `CUSTOM`), Pos Dana (`fundId`), dan Rekening Kas/Bank (`cashBankId`).
- **Dashboard Container Interaktif:**
  - `DashboardContainer.tsx`: Komponen client yang mengorkestrasi state filter, tooltips interaktif, indikator tren naik/turun, dan empty states.
- **Pengujian & Verifikasi:**
  - `tests/dashboard-service.test.ts`: 10 pengujian otomatis baru mencakup kalkulasi, filter, aturan invarian, insights engine, dan server-side RBAC.
  - Total 49/49 pengujian Vitest LULUS (100% PASS).

---

### [Milestone 3] - 2026-12-01
#### Ditambahkan:
- Enterprise Design Tokens: Deep Navy (`#061527`), Elevated Navy (`#112a4a`), Card Surface (`#0b2545`), Emerald Income, Rose Expense, Amber Warning, Blue Info.
- Konvensi Format Keuangan Indonesia (`formatRupiah`, `formatTanggalWIB`, `formatPersentase`, `formatAngka`, `.tabular-nums`).
- Komponen UI Reusable (`Button`, `Badge`, `Card`, `Modal`, `EmptyState`, `Skeleton`).
- Application Shell (`Sidebar`, `Header`, `AppShell`) dengan navigasi 10 grup (A–J) dan penanda `BELUM TERSEDIA`.

---

### [Milestone 2] - 2026-12-01
#### Ditambahkan:
- Skema PostgreSQL relasional dengan tipe `Decimal(19, 2)`.
- Skrip migrasi DDL SQL `prisma/migrations/20261201000000_init/migration.sql`.
- Seeder idempoten `prisma/seed.ts`.
- Autentikasi scrypt OWASP, token sesi 64-karakter, HttpOnly cookie, RBAC 8 peran, rate limiter, jejak audit forensik, mesin integritas ISAK 35, dan skrip backup/restore SHA-256.

---

### [Milestone 1] - 2026-12-01
#### Ditambahkan:
- Setup proyek Next.js 15 App Router, TypeScript strict, Tailwind CSS, Docker Compose PostgreSQL 16, Vitest.

---

### [Milestone 0] - 2026-12-01
#### Ditambahkan:
- Inspeksi menyeluruh proyek legacy `C:\CHURCH-FINANCE-AI` dan 7 dokumen fondasi migrasi.

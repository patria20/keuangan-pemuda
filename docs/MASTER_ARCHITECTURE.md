# MASTER ARCHITECTURE SPECIFICATION
## Church Finance Intelligence Platform

**Tanggal:** 06 Desember 2026

## 1. Stack Teknologi
- **Framework:** Next.js 15 App Router (TypeScript Strict)
- **Database ORM:** Prisma 6 (`prisma/schema.prisma`, `Decimal(19, 2)` untuk nilai moneter)
- **Database Target:** PostgreSQL 16 (`docker-compose.yml` tersedia)
- **Visualisasi:** Recharts + SVG Sparklines ringan
- **Validasi:** Zod schemas (`src/modules/transactions/validation.ts`)
- **Keamanan:** `crypto.scrypt` password hashing, HMAC-SHA256 signed HttpOnly cookies (`cf_session`), Sliding-window Rate Limiter, 8-Role Server-Side RBAC (`src/modules/auth/rbac.ts`), Security Headers & CSP (`next.config.js`).
- **Pengujian:** Vitest 3.2.7

## 2. Prinsip Arsitektur Keuangan (Single Source of Truth)
1. **Double-Entry Mandatory (`JournalService`)**: Setiap transaksi menghasilkan `BalancedJournalEntry` dengan `Σ Debit === Σ Kredit`.
2. **Transfer Neutrality**: Transfer antar Kas/Bank hanya menyentuh akun Aset (`1xxx`), tidak pernah menambah pendapatan (`4xxx`) atau beban (`5xxx`).
3. **Custodial Member Savings (`MemberService`)**: Tabungan anggota dicatat pada Akun Liabilitas `2101` dan Iuran Komisi pada Akun `2103` — dilarang keras diakui sebagai pendapatan gereja.
4. **Restricted Fund Custody (`CashBankService`)**: Validasi likuiditas rekening & pos dana sebelum pengeluaran dan otorisasi diposting.
5. **Zero Hard Delete (`ReversalService`)**: Transaksi terposting hanya dikoreksi via Counter-Entry Reversal.
6. **Closed-Period Protection (`MasterDataService`)**: Periode yang dikunci menolak posting atau reversal baru.
7. **Read-Only Simulation & AI (`SimulationEngine`, `AnalyticsEngine`)**: Simulasi What-If dan AI Advisor tidak pernah mengubah saldo atau jurnal aktual.

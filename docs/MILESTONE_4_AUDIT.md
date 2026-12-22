# MILESTONE 4 — AUDIT SEBELUM IMPLEMENTASI
## Church Finance Intelligence Platform

**Tanggal Audit:** 1 Desember 2026  
**Auditor:** Elite Engineering Team (Principal Software Architect, Database Engineer, Financial Systems Analyst)  
**Tujuan:** Memeriksa kesiapan fondasi sistem sebelum membangun Main Financial Dashboard (Milestone 4).

---

## 1. Hasil Audit Baseline Komponen

| Komponen | Status Baseline | Catatan Audit & Temuan |
|:---|:---:|:---|
| **TypeScript Typecheck** | **PASS** | `npx tsc --noEmit` lulus tanpa galat kompilasi. |
| **Vitest Tests** | **PASS** | 39/39 pengujian lulus (100% PASS across 6 test suites). |
| **Prisma Schema** | **VALID** | Skema `prisma/schema.prisma` mencakup `Account`, `Fund`, `CashBankAccount`, `Category`, `TransactionBatch`, `Transaction`, `Budget`. Seluruh kolom saldo & transaksi menggunakan `Decimal(19, 2)`. |
| **Konektivitas Docker Host** | **BLOCKED** | Docker Desktop terpasang di host Windows namun servis daemon belum diaktifkan oleh pengguna. Sesuai aturan: **tidak boleh mengklaim PostgreSQL aktif jika daemon belum berjalan**. |
| **Status Dashboard UI M3** | **TERPASANG** | Shell antarmuka Deep Navy, Sidebar Group A–J, Header dinamis, dan kartu ringkasan dasar telah dibuat di M3, namun saat ini masih menggunakan representasi statis. Milestone 4 akan menghubungkan perhitungan ke service dinamis dengan data terstruktur dan filter interaktif. |

---

## 2. Kebutuhan Arsitektur Milestone 4

1. **Server-Side Financial Calculation Engine (`DashboardService`)**:
   - Memproses data transaksi aktual dengan aturan ketat:
     - **Pemasukan:** Transaksi bertipe `INCOME`, `isReversed === false`.
     - **Pengeluaran:** Transaksi bertipe `EXPENSE`, `isReversed === false`.
     - **Surplus/Defisit:** `Pemasukan - Pengeluaran`.
     - **Netralitas Transfer:** Transaksi bertipe `TRANSFER` antar rekening kas/bank **dilarang keras** dihitung sebagai pemasukan atau pengeluaran.
     - **Tabungan Anggota:** Transaksi `SAVINGS_DEPOSIT` diklasifikasikan sebagai penambahan Liabilitas titipan (Akun `2101`), bukan pemasukan.
     - **Eksklusi Reversal:** Transaksi berstatus `isReversed: true` dikeluarkan dari perhitungan pendapatan dan beban periode berjalan.
2. **Filter Fleksibel Konsisten**:
   - Periode: `TODAY`, `LAST_7_DAYS`, `THIS_MONTH`, `LAST_MONTH`, `THIS_YEAR`, `CUSTOM`.
   - Filter Pos Dana (`fundId`) dan Rekening Kas/Bank (`cashBankId`).
3. **Grafik Recharts Terpadu**:
   - Tren Pemasukan & Pengeluaran.
   - Tren Arus Kas Bulanan/Harian.
   - Distribusi Pengeluaran per Kategori.
   - Distribusi Saldo per Kelompok Dana.
   - Perbandingan Anggaran vs Realisasi.
4. **Financial Insights Deterministik**:
   - Berbasis aturan analitik rasio keuangan dan kepatuhan kas tanpa klaim AI palsu.

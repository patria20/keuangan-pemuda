# PERFORMANCE AUDIT — PEMUDA GMIM FINANCE (v3.0)

**Tanggal Audit:** 22 Desember 2026

## Temuan Performa & Skalabilitas

1. **Fetch Seluruh Transaksi Sekaligus (`perPage = 999999`)**
   - **Bukti:**
     - `src/app/api/dashboard/route.ts:25`: `TransactionService.getTransactions({}, 1, 999999).data`
     - `src/app/api/transactions/approvals/route.ts:38`: `TransactionService.getTransactions({}, 1, 999999).data`
     - `src/modules/integrations/pemuda-sheets-service.ts:212`: `getTransactions({}, 1, 999999).data`
     - `src/modules/automation/encrypted-backup-service.ts:69`: `getTransactions({}, 1, 999999).data`
   - **Dampak:** Saat data transaksi bertumbuh di PostgreSQL, pola ini akan menyebabkan beban memori tinggi dan latensi respons lambat.
   - **Solusi:** Gunakan agregasi SQL (`SUM`, `GROUP BY`, `COUNT`), query `findUnique({ where: { id } })`, dan pagination cursor/offset di level database.

2. **Demo Seeding Berulang di API Route**
   - **Bukti:** `TransactionService.ensureDemoLedgerSeeded()` dipanggil di setiap request ke `/api/dashboard`, `/api/transactions`, `/api/transactions/approvals`.
   - **Solusi:** Pindahkan seeding ke `prisma/seed.ts` (CLI) dan hapus pemanggilan seeding dari API route.

3. **Fetch Notifikasi di Setiap Perpindahan Halaman**
   - **Bukti:** `src/components/layout/Header.tsx:86-97` menjalankan `fetch("/api/otomasi/notifikasi?limit=5")` di `useEffect` dengan dependency `[pathname]`.
   - **Solusi:** Gunakan cache ringan / state context atau revalidate terbatas agar tidak memicu request berulang di setiap klik navigasi.

4. **Database Query Index Gap**
   - **Bukti:** Model di `prisma/schema.prisma` belum memiliki composite index untuk filter umum seperti `(txDate, txType, isReversed)` atau `(memberId, txDate)`.
   - **Solusi:** Tambahkan index sesuai pola query laporan dan filter dashboard saat migrasi ke Supabase PostgreSQL.

5. **State In-Memory `globalThis` pada Serverless (Vercel)**
   - **Dampak:** Selain risiko kehilangan data, menyimpan seluruh ledger, draft, dan backup base64 di RAM berisiko memicu lonjakan penggunaan memori serverless function.


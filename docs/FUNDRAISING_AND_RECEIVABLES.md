# Pencarian Dana, Piutang & Utang Pemuda GMIM

- **Fundraising & Piutang:** `src/modules/fundraising/fundraising-service.ts` & `src/app/api/pencarian-dana/route.ts`.
  - Janji pembayaran (pledge) **tidak pernah** dicatat sebagai kas masuk sebelum uang benar-benar diterima (`recordPayment`).
  - Mendukung pembayaran sebagian/cicilan, riwayat penagihan, AI payment matcher (`matchPaymentToPledge`), serta laporan target, diterima, piutang, persentase pencapaian, daftar belum bayar, dan daftar lunas.
- **Modul Utang:** `src/modules/debt/debt-service.ts`, `src/app/api/utang/route.ts`, dan UI `src/app/keuangan/utang/page.tsx`.
  - Mencatat kreditur, alasan, nominal, jatuh tempo, cicilan bertahap, sisa kewajiban, dan status pelunasan.

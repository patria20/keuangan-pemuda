# Laporan Pertanggungjawaban Keuangan Mingguan & PDF

- **Service:** `src/modules/reports/weekly-report-service.ts` (`WeeklyReportService`).
- **14 Poin Laporan Wajib:**
  1. Saldo kas, 2. Saldo bank, 3. Saldo e-wallet, 4. Total pemasukan, 5. Total pengeluaran, 6. Rincian belanja, 7. Tabungan anggota, 8. Iuran anggota, 9. Piutang pencarian dana, 10. Utang, 11. Persembahan ibadah terpisah, 12. Anggaran kegiatan, 13. Saldo akhir, 14. Transaksi yang belum lengkap.
- **Format Output:** Ringkasan siap kirim ke Telegram (`formatTelegramSummary`) dan dokumen siap cetak/arsip PDF (`buildPrintablePdfDocument`).

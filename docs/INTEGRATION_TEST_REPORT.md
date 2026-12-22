# Laporan Pengujian Integrasi (17 Area Wajib)

- **Suite Pengujian Utama:** `tests/pemuda-gmim-master.test.ts` + seluruh suite `tests/*.test.ts`.
- **Cakupan 17 Area Wajib:**
  1. OCR & ekstraksi nominal, 2. Kategorisasi transaksi, 3. Konfirmasi transaksi, 4. Koreksi transaksi, 5. Pencegahan duplikasi, 6. Perhitungan saldo, 7. Pemisahan persembahan dari kas, 8. Tabungan anggota, 9. Iuran anggota, 10. Piutang, 11. Utang, 12. Pembayaran sebagian, 13. Google Sheets sync (16 tab, idempoten, retry), 14. Telegram authorization + WITA reminder + laporan mingguan, 15. Backup terenkripsi, 16. Uji restore & deteksi korup, 17. Audit trail.
- **Catatan Lingkungan:** Daemon PostgreSQL pada `localhost:5432` tidak aktif pada mesin host saat pengujian dijalankan, sehingga pengujian integrasi database & layanan berjalan melalui Vitest/in-memory store terisolasi serta audit fallback buffer. Pengujian live Telegram bot API ke server Telegram memerlukan `TELEGRAM_BOT_TOKEN` & webhook HTTPS publik saat deployment.

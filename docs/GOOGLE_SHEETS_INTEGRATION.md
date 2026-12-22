# Integrasi Google Sheets (16 Tab) & Google Drive Archive

- **Service Utama:** `src/modules/integrations/pemuda-sheets-service.ts` (`PemudaSheetsSyncService`) & `src/modules/integrations/google-drive-service.ts` (`GoogleDriveArchiveService`).
- **16 Tab Resmi:** `00_DASHBOARD`, `01_KAS_UTAMA`, `02_BANK`, `03_E_WALLET`, `04_PEMASUKAN`, `05_PENGELUARAN`, `06_TABUNGAN_ANGGOTA`, `07_IURAN_ANGGOTA`, `08_PERSEMBAHAN`, `09_PENCARIAN_DANA`, `10_PIUTANG`, `11_UTANG`, `12_ANGGARAN`, `13_LAPORAN_BULANAN`, `14_AUDIT_LOG`, `15_BACKUP_LOG`.
- **Aturan Sinkronisasi:** Format Rupiah & tanggal Indonesia, freeze header, filter aktif, conditional formatting status, upsert idempoten berbasis `transactionId` (mencegah duplikasi baris), serta mekanisme retry saat sinkronisasi gagal. PostgreSQL tetap sumber data utama.

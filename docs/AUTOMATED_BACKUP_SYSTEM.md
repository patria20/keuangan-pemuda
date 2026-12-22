# Sistem Backup Terenkripsi & Otomasi WITA

- **Backup Terenkripsi:** `src/modules/automation/encrypted-backup-service.ts` (`EncryptedBackupService`) mengenkripsi snapshot dengan **AES-256-GCM** dan memverifikasi integritas **SHA-256** sebelum menyatakan backup berhasil.
- **Uji Restore & Retensi:** `EncryptedBackupService.testRestore(backupId)` melakukan dekripsi nyata dan memverifikasi checksum serta jumlah record; kegagalan mengirim notifikasi `CRITICAL`/`HIGH`.
- **Arsip Google Drive:** `src/modules/integrations/google-drive-service.ts` mengarsipkan paket terenkripsi.
- **Penjadwalan WITA (`Asia/Makassar`):** `src/modules/automation/wita-scheduler-service.ts` mengatur jadwal Sabtu 19.00, Minggu setelah ibadah, dan Sabtu malam dengan batas pengingat maksimal (`maxFollowUpReminders`) agar tidak pernah spam.

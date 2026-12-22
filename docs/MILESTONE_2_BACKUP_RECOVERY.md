# MILESTONE 2 — BACKUP & DISASTER RECOVERY
## Church Finance Intelligence Platform

---

## 1. Prosedur Pencadangan (Backup)

Pencadangan basis data PostgreSQL dijalankan secara terstruktur menggunakan skrip:
`scripts/backup-db.ps1`

### Fitur Keamanan Skrip Backup:
1. **Zero Secret Printing:** Password dan token koneksi tidak pernah ditampilkan atau dicetak pada konsol maupun log.
2. **Checksum SHA-256 Otomatis:** Setiap file cadangan (`.sql`) secara otomatis menghasilkan file hash pendamping (`.sha256`) untuk memverifikasi integritas berkas dari kerusakan disk atau sabotase.
3. **Kebijakan Retensi:** File cadangan yang lebih tua dari batas retensi (default: 30 hari) akan dibersihkan secara otomatis untuk menghemat ruang penyimpanan.

### Perintah Eksekusi:
```powershell
.\scripts\backup-db.ps1 -BackupDir "backups" -RetentionDays 30
```

---

## 2. Prosedur Pemulihan (Disaster Recovery Runbook)

Pemulihan dijalankan menggunakan skrip:
`scripts/restore-db.ps1`

### Alur Kerja Pemulihan Aman:
1. **Pemeriksaan Checksum SHA-256:**
   Skrip mencocokkan hash aktual berkas backup dengan file `.sha256`. Jika hash tidak cocok, proses restorasi langsung dihentikan (*Integrity Abort*).
2. **Konfirmasi Tindakan Destruktif:**
   Pengguna wajib mengetik teks `RESTORE` sebelum basis data ditimpa, untuk mencegah kesalahan operasional bendahara/admin.
3. **Pengujian Pemulihan ke Database Terpisah:**
   Sebelum memulihkan ke basis data utama, uji coba pemulihan dapat diarahkan ke target pengujian:
   ```powershell
   .\scripts\restore-db.ps1 -BackupFilePath "backups\cf_backup_YYYYMMDD_HHMMSS.sql" -TargetDatabase "church_finance_test_db"
   ```
4. **Verifikasi Keseimbangan Pasca-Restorasi:**
   Setelah restorasi, jalankan pemeriksaan integritas:
   $$\sum \text{Debit} - \sum \text{Kredit} = 0$$

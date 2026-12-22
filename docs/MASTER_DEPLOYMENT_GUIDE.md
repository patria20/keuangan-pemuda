# MASTER DEPLOYMENT & OPERATIONS GUIDE
## Church Finance Intelligence Platform

## 1. Prasyarat Lingkungan Produksi
- Node.js 20+ LTS
- PostgreSQL 16 (dapat dijalankan melalui `docker compose up -d`)
- Environment Variables wajib pada `.env`:
  - `DATABASE_URL`
  - `AUTH_SECRET` (wajib minimal 32 karakter acak untuk produksi)
  - `NODE_ENV=production`
  - Opsional: `TELEGRAM_BOT_TOKEN`, `GOOGLE_SPREADSHEET_ID`, `OLLAMA_BASE_URL`

## 2. Langkah Deployment Standar
1. Instal dependensi: `npm ci`
2. Jalankan PostgreSQL dan terapkan migrasi: `npx prisma migrate deploy`
3. Jalankan seeder idempoten awal: `npx tsx prisma/seed.ts`
4. Bangun aplikasi produksi: `npm run build`
5. Jalankan server produksi: `npm run start`

## 3. Backup & Disaster Recovery
- Jalankan pencadangan rutin via `scripts/backup-db.ps1` (otomatis menghitung checksum SHA-256 dan menerapkan retensi 30 hari).
- Uji pemulihan secara berkala ke database uji menggunakan `scripts/restore-db.ps1 -BackupFilePath <file.sql> -TargetDatabase church_finance_test_db`.
- Segera ganti seluruh kata sandi akun seed awal melalui menu **Sistem > Pengguna** setelah login pertama kali.

# Panduan Deployment — Pemuda GMIM Finance

1. Siapkan PostgreSQL dan isi `DATABASE_URL` di `.env`.
2. Jalankan `npx prisma migrate deploy` dan `npx prisma db seed`.
3. Isi `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `GEMINI_API_KEY`, `GOOGLE_SERVICE_ACCOUNT_JSON`, `GOOGLE_DRIVE_FOLDER_ID`, dan `BACKUP_ENCRYPTION_KEY`.
4. Jalankan `npm run build` dan `npm run start`.
5. Daftarkan URL HTTPS `/api/telegram/webhook` ke Telegram `setWebhook` dengan `secret_token`.

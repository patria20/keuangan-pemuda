# INTEGRATION STATUS — PEMUDA GMIM FINANCE (v3.0)

**Tanggal Audit:** 22 Desember 2026

| Integrasi | Status Aktual | Env Keys Ditemukan di `.env` | Temuan Teknis & Bukti |
|---|---|---|---|
| **Supabase / PostgreSQL + Prisma** | `PARTIALLY IMPLEMENTED / NOT WIRED` | `DATABASE_URL` = SET (len 128) | Hanya 3 panggilan Prisma nyata di `src/` (`health/route.ts`, `sistem/route.ts`, `audit-logger.ts`). 24 module service memakai `globalThis` in-memory. Migrasi SQL tidak sinkron dengan 5 model terakhir di `schema.prisma`. |
| **Telegram Bot API** | `PARTIALLY IMPLEMENTED / NOT CONNECTED` | `TELEGRAM_BOT_TOKEN` = **MISSING**, `TELEGRAM_WEBHOOK_SECRET` = **MISSING**, `OWNER_TELEGRAM_ID` = **MISSING** | Webhook `/api/telegram/webhook` tidak memanggil `api.telegram.org` (`sendMessage`, `answerCallbackQuery`, `getFile`). Allowlist memblokir non-terdaftar (melanggar `ANYONE_DRAFT`). `isOwner` hardcoded `"TG-8812031"`. |
| **AI Provider (Hybrid)** | `NOT CONNECTED / MISMATCH` | `OLLAMA_BASE_URL` = SET, `AI_MODEL_NAME` = SET, `GEMINI_API_KEY` = **MISSING** | `receipt-ocr-service.ts` memanggil Gemini API (`GEMINI_API_KEY`), bukan Ollama. Belum ada adapter AI provider terpadu. |
| **Receipt OCR** | `PARTIALLY IMPLEMENTED` | Bergantung pada `GEMINI_API_KEY` | Parser regex teks tersedia, namun webhook tidak mengunduh gambar Telegram (`file_id`), dan regex belum mengekstrak `qty`, `unitPrice`, `subtotal`, `tax`, `transactionNumber`. |
| **Google Sheets API** | `MOCK DATA / NOT IMPLEMENTED` | `GOOGLE_SERVICE_ACCOUNT_JSON` / `EMAIL` / `PRIVATE_KEY` / `SPREADSHEET_ID` = **MISSING** | `googleapis` belum terpasang di `package.json`. `pemuda-sheets-service.ts` hanya menyimpan 16 tab (bukan 18) di `globalThis`. |
| **Google Drive API** | `MOCK DATA / NOT IMPLEMENTED` | `GOOGLE_DRIVE_FOLDER_ID` = **MISSING** | `google-drive-service.ts` hanya membuat fake ID `gdrive-${sha256.slice(0,12)}` di RAM. |
| **Encrypted Backup** | `PARTIALLY IMPLEMENTED / IN-MEMORY` | `BACKUP_ENCRYPTION_KEY` = **MISSING** | Logika AES-256-GCM + SHA-256 ada, tetapi fallback key hardcoded, backup disimpan di RAM `globalThis`, `internalDebts` belum di-backup, dan `contentBase64` tidak dikirim ke Drive. |

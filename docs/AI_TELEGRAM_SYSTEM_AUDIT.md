# AI & TELEGRAM SYSTEM AUDIT — GMIM FINANCE AI (PHASE 0)

**Tanggal:** 29 Desember 2026  
**Institusi:** Jemaat GMIM Bukit Hermon Kinaleosan — Wilayah Bitung 8/VIII  
**Produk:** GMIM FINANCE AI (`Pemuda GMIM Finance`)  
**Zona Waktu:** `Asia/Makassar` (WITA) | **Mata Uang:** IDR

---

## 1. Status Modul Aktual

| Modul | Lokasi File | Status Aktual | Catatan |
|---|---|---|---|
| **Telegram Bot Service** | `src/modules/telegram/telegram-bot-service.ts` | **IMPLEMENTED (In-Memory)** | Mendukung `ANYONE_DRAFT`, `/start`, `/menu`, `/bantuan`, `/saldo`, `/transaksi`, `/menunggu`, `/piutang`, `/utang`, `/persembahan`, `/pengingat`, `/laporan`, tanya-jawab grounded anti-halusinasi, dan pengingat persembahan 7 hari (`checkWeeklyOfferingReminder()`). |
| **Telegram HTTP Client** | `src/modules/telegram/telegram-api-client.ts` | **IMPLEMENTED (Belum Uji Live)** | Mendukung `sendMessage()` + inline keyboard, `answerCallbackQuery()`, dan `downloadFileAsBase64()` (`getFile`). Belum diuji terhadap server Telegram live (menunggu deploy HTTPS Vercel + `setWebhook`). |
| **Telegram Webhook** | `src/app/api/telegram/webhook/route.ts` | **IMPLEMENTED (In-Memory Dedup)** | Validasi `x-telegram-bot-api-secret-token`, deduplikasi `update_id` (RAM fallback), tombol `CMD:/...` dan `CONFIRM/EDIT/CANCEL`, serta download foto struk. |
| **Telegram Auth** | `src/modules/telegram/telegram-auth.ts` | **IMPLEMENTED** | Memprioritaskan `OWNER_TELEGRAM_ID` dari env, mendukung `Role.OWNER`, rate limit per user, timing-safe secret check. |
| **Receipt OCR** | `src/modules/telegram/receipt-ocr-service.ts` | **PARTIALLY IMPLEMENTED** | Parser teks regex + opsional `fetch` ke Gemini 2.0 Flash Vision (`GEMINI_API_KEY`). Belum ada adapter Ollama terpadu. |
| **Central AI Orchestrator** | *Belum ada* | **NOT IMPLEMENTED** | Belum ada `AIOrchestrator` / `AIIntentRouter` / `AIConversationService` terpusat yang dipakai bersama oleh Website AI Chat dan Telegram. |
| **Telegram Repository** | `src/repositories/telegram-repository.ts` | **IMPLEMENTED (Belum Wired)** | Prisma repository untuk `TelegramUpdate` dan `TelegramDraft` sudah tersedia dan teruji mock Prisma. |
| **Health Center** | `src/app/api/sistem/kesehatan/route.ts`, `src/app/sistem/kesehatan/page.tsx` | **IMPLEMENTED** | Memantau koneksi Supabase, env secrets, status Telegram/Gemini/Google, serta pengingat/anomali keuangan. |

## 2. Temuan & Gap Utama
1. **Penyimpanan Draft & Deduplikasi Masih In-Memory:** `telegram-bot-service.ts` dan `webhook/route.ts` belum memanggil `TelegramRepository` secara langsung.
2. **Website AI Chat Belum Berbagi Engine dengan Telegram:** Perlu `AIOrchestrator` tunggal agar Website dan Telegram memakai aturan keuangan yang sama persis.
3. **Integrasi Live Telegram Belum Terverifikasi:** Memerlukan URL HTTPS publik (Vercel) dan pendaftaran webhook via `setWebhook`.
4. **Identitas Bot:** `src/config/brand.ts` sudah menetapkan `botName: "GMIM FINANCE AI"` dan `officialName: "Jemaat GMIM Bukit Hermon Kinaleosan"`.

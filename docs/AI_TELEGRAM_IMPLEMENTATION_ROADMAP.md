# AI & TELEGRAM IMPLEMENTATION ROADMAP

## Tahapan Bertahap (Aman & Terukur)
1. **Phase 0 (Selesai):** Audit sistem aktual, pemetaan arsitektur, dan roadmap (`AI_TELEGRAM_SYSTEM_AUDIT.md`, `AI_TELEGRAM_ARCHITECTURE.md`, `AI_TELEGRAM_IMPLEMENTATION_ROADMAP.md`).
2. **Phase 1 — Central AI Orchestration Layer:** Bangun `AIOrchestrator` + `AIIntentRouter` + `FinancialContextService` terpadu agar Website AI dan Telegram berbagi logika yang sama.
3. **Phase 2 — Sambungkan Persistence `TelegramRepository`:** Ganti RAM `draftsStore` dan `processedUpdates` ke `TelegramRepository` (Supabase PostgreSQL).
4. **Phase 3 — Conversational Ambiguity & Command Menu:** Perluas alur klarifikasi transaksi ambigu dan daftarkan perintah resmi via Telegram `setMyCommands`.
5. **Phase 4 — Website AI Chat UI:** Integrasikan halaman AI chat dan floating assistant ke `AIOrchestrator` (read-only + saran pertanyaan).
6. **Phase 5 — Deploy Vercel & Live Webhook QA:** Deploy ke HTTPS publik, jalankan `setWebhook`, uji kirim pesan/tombol/foto struk dari Telegram HP nyata.

# Laporan Keamanan — Pemuda GMIM Finance

- **Single-Owner Authorization:** Hanya OWNER (`TG-8812031` / `bendahara`) yang dapat mengonfirmasi, mengedit, atau membatalkan transaksi resmi. Pengirim lain hanya membuat draft.
- **Telegram Webhook:** Verifikasi `X-Telegram-Bot-Api-Secret-Token` dengan `crypto.timingSafeEqual`, allowlist user ID, dan rate limiting.
- **Sesi & Password:** Enkripsi Scrypt + sesi HttpOnly HMAC; tidak ada token sensitif di frontend.
- **Integritas Pembukuan & Backup:** Zero hard delete (koreksi via `ReversalService`), audit trail immutable, dan backup terenkripsi AES-256-GCM + SHA-256.

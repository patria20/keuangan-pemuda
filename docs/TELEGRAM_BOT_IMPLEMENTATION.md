# Implementasi Telegram AI Financial Bot

- **Allowlist & Secret Verification:** `src/modules/telegram/telegram-auth.ts` memverifikasi header `X-Telegram-Bot-Api-Secret-Token` dan membatasi akses hanya ke 1–3 Telegram User ID bendahara/pencatat terdaftar (`TelegramAuthService.isAuthorized`), disertai rate limiter.
- **Alur Draft -> Konfirmasi:** `src/modules/telegram/telegram-bot-service.ts` tidak pernah mengubah saldo sebelum pengguna menekan tombol **KONFIRMASI**. Tersedia tombol **KOREKSI** dan **BATAL**.
- **Webhook & API:** `src/app/api/telegram/webhook/route.ts` & `src/app/api/telegram/route.ts`.
- **Proteksi Integritas:** Deteksi duplikat otomatis, idempotency key (`TG-CONFIRM-<draftId>`), validasi likuiditas sebelum posting pengeluaran, dan pengiriman nomor transaksi beserta saldo terbaru setelah sukses.

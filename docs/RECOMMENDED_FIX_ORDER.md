# RECOMMENDED FIX ORDER — GMIM FINANCE AI

1. **[P0 — Wajib untuk Zero-Data Murni]** Hubungkan seluruh service runtime (`TransactionService`, `MemberService`, `FundraisingService`, `DebtService`, `InternalDebtService`, `OfferingService`, `TelegramBotService`) ke `src/repositories/` dan hapus pemanggilan `ensureDemoLedgerSeeded()` dari API routes & dashboard SSR.
2. **[P1 — Integrasi Live]** Deploy ke Vercel (HTTPS publik), isi Environment Variables, dan daftarkan webhook Telegram via `setWebhook`.
3. **[P1 — Google Sheets & Drive]** Pasang paket `googleapis` dan hubungkan `pemuda-sheets-service.ts` & `google-drive-service.ts`.
4. **[P2 — QA & UI]** Uji tampilan HP fisik (360px–1440px), alur token privat `/anggota-portal`, dan redirect login sesuai jenis petugas.

# AI & TELEGRAM ARCHITECTURE — GMIM FINANCE AI

## Prinsip Utama
1. **Satu Sumber Data Keuangan:** Website AI dan Telegram Bot membaca/menulis melalui service & Prisma repository yang sama (`src/repositories/`).
2. **Deterministic Calculations:** Seluruh perhitungan saldo, iuran, tabungan, piutang, dan utang dihitung oleh backend (`Prisma.Decimal`), **bukan** oleh LLM.
3. **Human-in-the-Loop (OWNER Only):** AI hanya membuat draft, menjelaskan data, mendeteksi anomali, dan memberi simulasi. Hanya **OWNER** yang boleh mengonfirmasi/mengoreksi transaksi resmi.
4. **Anti-Halusinasi:** Jika data tidak lengkap atau pertanyaan ambigu, AI wajib meminta klarifikasi alih-alih menebak.

## Arsitektur Target
```text
[Website AI Chat] ──┐
                    ├──> AIOrchestrator ──> FinancialContextService ──> Prisma Repositories ──> Supabase PostgreSQL
[Telegram Webhook] ─┘        │
                             ├──> AIIntentRouter (pertanyaan / draft / simulasi / menu)
                             ├──> ReceiptOcrService (Gemini Vision / fallback teks)
                             └──> AIResponseFormatter (Bahasa Indonesia, IDR, WITA)
```

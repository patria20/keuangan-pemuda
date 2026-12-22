# ARCHITECTURE GAP ANALYSIS — PEMUDA GMIM FINANCE (v3.0)

**Tanggal Audit:** 22 Desember 2026

## 1. Gap `SINGLE OWNER` Architecture

| Aspek | Target Master Prompt v3.0 | Kondisi Aktual | Lokasi File | Dampak |
|---|---|---|---|---|
| Model Role | Satu administrator (`OWNER`) + akses anggota terbatas | 8 role enterprise (`SUPER_ADMIN`, `SYSTEM_ADMIN`, `TREASURER`, `DEPUTY_TREASURER`, `AUDITOR`, `PASTOR`, `RECORDER`, `MEMBER`) | `prisma/schema.prisma:14-23`, `src/modules/auth/rbac.ts`, `src/modules/auth/auth-service.ts` | Kompleksitas berlebihan, kebingungan hak akses, Two-Person Rule menghambat operasional 1 orang OWNER. |
| Halaman Login | Login sederhana khusus OWNER | 8 tombol preset peran + teks password default `GerejaAman2026!` | `src/app/login/page.tsx:10-19, 198` | Tidak sesuai identitas Pemuda GMIM dan membahayakan keamanan. |
| Identitas OWNER Telegram | Diverifikasi dari env/DB (`OWNER_TELEGRAM_ID`) | Hardcoded `user.telegramUserId === "TG-8812031"` | `src/modules/telegram/telegram-auth.ts:74-77` | Tidak dapat bekerja dengan akun Telegram pemilik sebenarnya tanpa ubah kode. |

## 2. Gap `TELEGRAM_ACCESS = ANYONE_DRAFT`

- **Kondisi Aktual:** `TelegramBotService.handleIncomingMessage` (`src/modules/telegram/telegram-bot-service.ts:177-189`) memblokir semua ID di luar `allowlist`.
- **Target:** Siapa pun dapat mengirim pesan/bukti sebagai **draft** (`status = AWAITING_OWNER_CONFIRMATION` / `NEEDS_INFO`), tidak boleh membaca saldo rahasia, utang internal, atau melakukan konfirmasi/koreksi/batal atas transaksi resmi.
- **Gap Webhook:** `src/app/api/telegram/webhook/route.ts` belum memanggil Telegram Bot API (`sendMessage`, `answerCallbackQuery`, `getFile`) dan belum menangani deduplikasi `update_id`.
- **Gap Storage:** Draft disimpan di `globalThis.__cfTgDrafts`, bukan tabel PostgreSQL `telegram_drafts`.

## 3. Gap `HYBRID AI` Strategy

- **Rules Engine:** Sudah ada dasar regex nominal/tanggal/akun, namun belum ada ekstraksi terstruktur (`qty`, `unitPrice`, `subtotal`, `tax`, `referenceNumber`) serta belum menggunakan `Decimal` untuk validasi aritmetika struk.
- **AI Provider Mismatch:** `.env` dan `.env.example` mengonfigurasi `OLLAMA_BASE_URL`/`AI_MODEL_NAME`, sementara `src/modules/telegram/receipt-ocr-service.ts:105` memanggil `GEMINI_API_KEY` (`gemini-2.0-flash`). Tidak ada abstraksi provider AI terpadu.

## 4. Gap Persistence (In-Memory vs Supabase PostgreSQL)

- **Single Source of Truth Dilanggar:** 24 service memakai `globalThis` sebagai database sementara. Hanya `audit-logger.ts` yang mencoba menulis ke Prisma (`auditLog.create`).
- **Demo Seeding Otomatis:** `TransactionService.ensureDemoLedgerSeeded()` dipanggil di `GET /api/dashboard`, `GET/POST /api/transactions`, dan `GET/POST /api/transactions/approvals`.

## 5. Gap Timezone (`Asia/Makassar / WITA`)

- `src/lib/formatters.ts` mengekspor `formatTanggalWIB` dan `formatWaktuWIB` dengan `timeZone: "Asia/Jakarta"`.
- `src/components/layout/Header.tsx` memanggil `formatTanggalWIB`.
- Seluruh pelaporan, audit, dan pengingat harus diseragamkan ke `Asia/Makassar` (WITA).

## 6. Gap Monetary Precision (`DECIMAL` vs `number`)

- Skema Prisma sudah benar (`@db.Decimal(19, 2)`), tetapi seluruh engine transaksi dan service di TypeScript melakukan aritmetika menggunakan JavaScript floating-point `number` yang berisiko pembulatan galat pada penjumlahan banyak transaksi.


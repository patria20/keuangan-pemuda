# IMPLEMENTATION ROADMAP — PEMUDA GMIM FINANCE (v3.0)

**Tanggal:** 22 Desember 2026  
**Prinsip:** Kerjakan bertahap sesuai risiko dan dependensi. Jangan melakukan refactor besar sebelum disetujui.

---

## Prioritas Tertinggi (Blocker Produksi & Keamanan)

### FASE 2 — Database Foundation, Security Hardening & Single Owner Auth
1. **Sinkronisasi Prisma Schema & Migrasi Supabase PostgreSQL:**
   - Tambahkan model yang hilang: `Member`, `DuesProgram`, `MemberObligation` (+ `waiverAmount`), `DuesPayment`, `MemberSavingsTransaction`, `WorshipOffering`, `FundraisingExpense`, `TelegramUpdate` (idempotency), `TelegramDraft`, `Notification`, `ScheduleConfig`, `ReminderLog`, `GoogleSyncLog`, `DriveArchive`, `BackupLog`, `ClosedPeriod`.
   - Buat migrasi baru yang sinkron (termasuk 5 tabel yang tertinggal: `fundraising_activities`, `fundraising_item_receivables`, `internal_owner_debts`, `organization_payables`, `data_change_history`).
   - Tambahkan kebijakan **Row Level Security (RLS)** SQL di Supabase (terutama `internal_owner_debts`, `users`, `sessions`, `audit_logs`).
   - Tambahkan index komposit untuk query dashboard/laporan.
2. **Keamanan & Transisi `SINGLE OWNER`:**
   - Hapus password default plaintext `GerejaAman2026!` dari `src/app/login/page.tsx` dan `auth-service.ts`.
   - Hapus fallback secret hardcoded (`AUTH_SECRET`, `BACKUP_ENCRYPTION_KEY`, `TELEGRAM_WEBHOOK_SECRET`) di produksi.
   - Hapus fallback dev default ke `TREASURER` dan header spoofing di `src/lib/api-auth.ts`.
   - Pindahkan sesi login ke tabel `sessions` PostgreSQL dan rate limiting ke persistent store.
   - Sederhanakan RBAC ke model `OWNER` (akses penuh) + `MEMBER` (portal terbatas).
3. **Core Financial Engine ke Prisma (Zero In-Memory):**
   - Ganti `globalThis` store pada `TransactionService`, `CashBankService`, `MasterDataService`, `MemberService`, `BudgetService`, `ChangeHistoryService` menjadi repository Prisma dengan `Decimal` (`prisma.$transaction`).
   - Hapus `TransactionService.ensureDemoLedgerSeeded()` dari API routes; pindahkan hanya ke `prisma/seed.ts`.
   - Standardisasi seluruh formatter & scheduler ke **`Asia/Makassar` (WITA)**.

### FASE 3 — Telegram AI Bot (`ANYONE_DRAFT` + `HYBRID AI` + OCR)
1. **Ubah Authorization ke `ANYONE_DRAFT`:**
   - Siapa pun boleh mengirim pesan/bukti untuk membuat draft di tabel `telegram_drafts`.
   - Hanya `OWNER_TELEGRAM_ID` (diverifikasi dari env/DB, bukan hardcoded `"TG-8812031"`) yang dapat mengeksekusi `CONFIRM`, `EDIT`, `CANCEL` transaksi resmi.
2. **Integrasi Telegram Bot API Nyata:**
   - Kirim balasan dengan `sendMessage` (beserta inline keyboard `KONFIRMASI`/`KOREKSI`/`BATAL`), `answerCallbackQuery`, dan unduh foto via `getFile`.
   - Terapkan deduplikasi `update_id` melalui tabel `telegram_updates`.
3. **Hybrid AI & Structured OCR:**
   - Buat adapter provider AI terpadu (Gemini Vision / Ollama).
   - Tingkatkan ekstraksi OCR untuk `storeName`, `txDate`, `transactionNumber`, `items[] (qty, unitPrice)`, `subtotal`, `tax`, `total`, dengan validasi aritmetika Decimal.

### FASE 4 — Fundraising Itemized, Payables, Confidential Internal Debt & Budget Scenarios
1. Hubungkan `FundraisingService` ke `FundraisingActivity` & `FundraisingItemReceivable` (penjualan barang qty × harga, modal, keuntungan, piutang kredit, status `SENGKETA`/`DIBATALKAN`).
2. Hubungkan `DebtService` ke `OrganizationPayable` dan `InternalDebtService` ke `InternalOwnerDebt`.
3. Pastikan `InternalOwnerDebt` memiliki proteksi server-side + RLS + tidak pernah bocor ke laporan/portal/Sheets/Telegram submitter.
4. Hubungkan `OfferingService` ke `WorshipOffering` (terpisah dari kas Pemuda) dan `BudgetService` ke `Budget` (+ skenario Hemat, Normal, Maksimal).

### FASE 5 — Member Portal Privacy & Verification
1. Sederhanakan model anggota sesuai spesifikasi Pemuda GMIM (hapus field `commission: LANSIA/PRIA/WANITA` dan kewajiban `email`).
2. Amankan `POST /api/anggota-portal` dengan rate limiting + OTP/kode akses privat anggota.
3. Sembunyikan `donorName` atau data sensitif lain yang tidak seharusnya publik.

### FASE 6 — Reporting, Google Sheets (18 Tab), Google Drive & Encrypted Backup
1. Perbarui `pemuda-sheets-service.ts` ke 18 tab wajib dan integrasikan `googleapis` nyata (idempotent upsert + retry + log ke `google_sync_logs`).
2. Integrasikan `google-drive-service.ts` nyata untuk arsip struk, laporan PDF, dan backup terenkripsi.
3. Perbaiki `encrypted-backup-service.ts` agar menyimpan metadata ke `backup_logs`, mengikutsertakan `internal_owner_debts` (terenkripsi), mengirim `contentBase64` ke Drive, dan menghapus fallback key hardcoded.
4. Verifikasi export PDF & Excel laporan mingguan (WITA).

### FASE 7 — UI/UX Finalization (Purple GMIM Design System)
1. Unifikasi design tokens ke palet **Purple GMIM (`#43236B`)** di `tailwind.config.ts`, `globals.css` (termasuk dark mode), `login/page.tsx`, `Header.tsx`, `Sidebar.tsx`, `DashboardContainer.tsx`, `TrendChart.tsx`, `Badge.tsx`, `Drawer.tsx`.
2. Gabungkan **`logo-gmim.jpg`** dan **`logo-pemuda-gmim.png`** secara proporsional di Sidebar dan Login.
3. Perbaiki `ITEM_ICON_MAP` di `Sidebar.tsx`, hapus duplicate href di `navigation.ts`, dan tambahkan menu privat `Utang Internal` khusus OWNER.
4. Lengkapi komponen reusable yang belum ada (`Breadcrumb`, `PageHeader`, `CurrencyDisplay`, `DateDisplay`, `ConfirmationDialog`, `LoadingSkeleton`, `ErrorState`, `PermissionDenied`, `TelegramDraftCard`, `AIAnalysisCard`).

### FASE 8 — Production Readiness & Verification
1. Jalankan pengujian otomatis end-to-end dengan database test terisolasi (termasuk uji RLS, `ANYONE_DRAFT`, `InternalOwnerDebt` denial, dan restore backup nyata).
2. Jalankan `tsc --noEmit`, `vitest run`, `npm run lint`, dan `npm run build` penuh.
3. Audit performa query, bundle size, dan responsivitas 320px–1440px.
4. Deploy ke Vercel + Supabase dengan seluruh environment variables produksi dan verifikasi webhook Telegram live.


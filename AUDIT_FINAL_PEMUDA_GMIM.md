# AUDIT FINAL — PEMUDA GMIM FINANCE

**Tanggal Audit:** 22 Desember 2026  
**Sifat Audit:** Read-only (tidak ada perubahan source code aplikasi, tidak ada pembacaan atau pengungkapan isi file rahasia/kredensial).  
**Lingkup:** Struktur proyek, 65 halaman/kompilasi Next.js, 26 API route, modul service, Prisma schema/migrasi/repository, autentikasi & otorisasi, Member Portal, Telegram AI, Google Sheets/Drive, backup/restore, UI/UX, dan pengujian otomatis.

---

## Ringkasan Hasil Pemeriksaan Statis & Test (Terbukti Saat Audit Ini)

| Pemeriksaan | Perintah | Status | Bukti |
|---|---|---|---|
| Prisma Schema | `npx.cmd prisma validate` | **PASS** | Exit code 0 — `The schema at prisma\schema.prisma is valid` |
| TypeScript Strict | `npx.cmd tsc --noEmit` | **PASS** | Exit code 0 — 0 error TypeScript |
| Automated Tests | `npx.cmd vitest run` | **PASS** | Exit code 0 — **16/16 test files, 142/142 tests passed** |
| Koneksi Database Live (Supabase) | Diuji sebelumnya via `prisma migrate status` | **BLOCKED** | `P1001` — tidak dapat menjangkau `pooler.supabase.com:6543` dari sandbox |

---

## A. SUDAH BERFUNGSI DAN TERBUKTI (Secara Logika Unit, API & Build)

1. **Prisma Schema & Migrasi Aditif Lengkap**
   - **Lokasi:** `prisma/schema.prisma`, `prisma/migrations/20261222000000_pemuda_gmim_complete_schema/migration.sql`
   - **Bukti:** `prisma validate` lulus (exit 0). Mencakup `Role.OWNER`, `Member`, `MemberSavings`, `MemberSavingsTransaction`, `MemberDues`, `MemberObligation` (`waiverAmount`), `DuesPayment`, `WorshipOffering`, `FundraisingActivity`, `FundraisingItem`, `FundraisingExpense`, `FundraisingItemReceivable`, `FundraisingPayment`, `InternalOwnerDebt`, `InternalOwnerDebtRepayment`, `OrganizationPayable`, `OrganizationPayableInstallment`, `FinancialPlan`, `TelegramUpdate`, `TelegramDraft`, `Notification`, `ScheduleConfig`, `ReminderLog`, `GoogleSyncLog`, `DriveArchive`, `BackupLog`, `ClosedPeriod`, `DataChangeHistory`, serta Supabase RLS deny-by-default.
2. **Prisma Repository Layer (Siap Produksi, Teruji dengan Mock Prisma)**
   - **Lokasi:** `src/repositories/` (`transaction-repository.ts`, `member-repository.ts`, `fundraising-repository.ts`, `debt-repository.ts`, `offering-repository.ts`, `telegram-repository.ts`, `audit-repository.ts`)
   - **Bukti:** Lulus `tests/phase2-repositories-and-security.test.ts` (11 test: transaksi atomik `Prisma.Decimal`, idempotency key, transfer netral, reversal counter-entry, fundraising subtotal `qty × unitPrice` & cicilan, isolasi persembahan ibadah, utang internal rahasia, deduplikasi `update_id`).
3. **Autentikasi Sesi API Tanpa Header Spoofing**
   - **Lokasi:** `src/lib/api-auth.ts`
   - **Bukti:** Header spoofing (`x-user-role`, `x-user-id`) dan fallback default `TREASURER` telah dihapus. Seluruh request API terproteksi wajib cookie `cf_session` terverifikasi HMAC. Terbukti pada `tests/phase2-repositories-and-security.test.ts`.
4. **Sistem Akses Petugas Berbasis Tugas (6 Jenis Petugas) + API/UI Manajemen Petugas**
   - **Lokasi:** `src/modules/auth/staff-access.ts`, `src/app/api/petugas/route.ts`, `src/app/sistem/petugas/page.tsx`, `src/components/ui/PermissionDenied.tsx`
   - **Bukti:** Lulus `tests/final-master-access-control.test.ts` (4 test: matriks permission granular 6 jenis petugas, assignment scope per kegiatan/anggota, penolakan otomatis saat dinonaktifkan, pencatatan `STAFF_ACCESS_DENIED` ke audit log).
5. **Token Akses Privat Member Portal (Non-Login Self-Service)**
   - **Lokasi:** `src/modules/members/member-portal-token.ts`, `src/app/api/anggota-portal/route.ts`
   - **Bukti:** Token acak kriptografis (`base64url`), disimpan sebagai hash SHA-256, memiliki expiry, dapat dicabut OWNER (`ISSUE_TOKEN`/`REVOKE_TOKEN`). Terbukti di `tests/final-master-access-control.test.ts`.
6. **Telegram `ANYONE_DRAFT` & Deduplikasi `update_id`**
   - **Lokasi:** `src/modules/telegram/telegram-bot-service.ts`, `src/app/api/telegram/webhook/route.ts`, `src/modules/telegram/telegram-auth.ts`
   - **Bukti:** Pengirim non-OWNER dapat membuat draft (`MENUNGGU KONFIRMASI OWNER`) tanpa tombol konfirmasi; ditolak saat mengakses `/saldo` atau `CONFIRM`/`EDIT`. Duplicate `update_id` ditolak (`deduplicated: true`).
7. **Design System Purple GMIM, Dual Logo Resmi, WITA, & Navigasi 23 Menu Unik**
   - **Lokasi:** `src/app/globals.css`, `tailwind.config.ts`, `src/lib/formatters.ts`, `src/config/navigation.ts`, `src/components/layout/Sidebar.tsx`, `src/components/layout/Header.tsx`, `src/app/login/page.tsx`
   - **Bukti:** Lulus `tests/youth-finance-redesign.test.ts`, `tests/design-system-and-shell.test.ts`, `tsc --noEmit`, dan `npm run build` (65/65 static pages).

---

## B. SUDAH ADA TETAPI BELUM BERFUNGSI SEPENUHNYA

1. **Service Layer Belum Tersambung ke `src/repositories/` (Masih In-Memory)**
   - **Lokasi:** 27 file di `src/` masih memakai `globalThis` (lihat bagian C & G).
   - **Masalah:** Repository Prisma sudah dibuat di `src/repositories/`, tetapi API routes & service runtime masih memanggil `Map`/array di memori `globalThis`.
   - **Dampak:** Pada restart server atau deployment serverless Vercel, data transaksi/anggota/petugas/draft/token akan hilang.
   - **Perbaikan:** Setelah migrasi Supabase `20261222000000_pemuda_gmim_complete_schema` dijalankan, hubungkan setiap service di `src/modules/` ke repository Prisma di `src/repositories/` dan hapus `globalThis` store.
   - **Pengujian:** Integration test CRUD terhadap database test PostgreSQL terpisah + restart server.
2. **Halaman Portal Anggota UI (`src/app/anggota-portal/page.tsx`) Belum Menampilkan Input `portalToken`/QR**
   - **Lokasi:** `src/app/anggota-portal/page.tsx`
   - **Masalah:** Backend `/api/anggota-portal` sudah mendukung `portalToken`, tetapi UI belum diselesaikan untuk membaca tautan/QR/token privat dan OWNER UI untuk menerbitkan/mencabut token.
   - **Dampak:** Anggota masih bergantung pada alur input nomor telepon di UI.
   - **Perbaikan:** Tambahkan tab/form input kode akses privat (`portalToken`) di `anggota-portal/page.tsx` dan tombol "Buat/Cabut Token Portal" di halaman `/anggota`.
   - **Pengujian:** Verifikasi end-to-end token valid, expired, revoked, dan penolakan akses lintas anggota dari browser.
3. **Otorisasi Granular Petugas Belum Dipasang di Semua API Route Operasional**
   - **Lokasi:** `src/app/api/pencarian-dana/route.ts`, `src/app/api/utang/route.ts`, `src/app/api/persembahan/route.ts`, `src/app/api/anggota/route.ts`
   - **Masalah:** Route tersebut masih menggunakan `authorizeApiRequest(req, Permission.*)` berbasis enum `Role` lama (mis. `RECORDER` diberi `VIEW_TRANSACTIONS` / `CREATE_INCOME`). Belum memfilter data berdasarkan `StaffAccessService.canAccessActivity()` / `canAccessMember()`.
   - **Dampak:** Risiko petugas melihat kegiatan/anggota di luar penugasannya apabila diberikan role `RECORDER`.
   - **Perbaikan:** Integrasikan middleware/helper otorisasi `StaffAccessService` di setiap route dan filter hasil query berdasarkan `assignedActivityIds` / `assignedMemberIds`.
   - **Pengujian:** Buat 2 petugas dengan tugas kegiatan berbeda; pastikan petugas A mendapat 403/kosong saat meminta kegiatan B.
4. **Halaman Login Belum Mengarahkan Petugas ke Dashboard Sesuai Jenis Tugas**
   - **Lokasi:** `src/app/login/page.tsx`
   - **Masalah:** Setelah login sukses, selalu `router.push("/dashboard")`, belum menggunakan `STAFF_DEFAULT_REDIRECT`.
   - **Dampak:** Petugas yang seharusnya langsung ke dashboard penagihan/iuran/tabungan akan diarahkan ke `/dashboard` OWNER.
   - **Perbaikan:** Kembalikan `redirectTo` dari `/api/auth/login` berdasarkan role (`OWNER` → `/dashboard`, petugas → `STAFF_DEFAULT_REDIRECT[staffType]`).
   - **Pengujian:** Login sebagai `PETUGAS_PENAGIHAN` dan pastikan redirect ke `/keuangan/pencarian-dana`.

---

## C. MASIH SIMULASI ATAU DATA DUMMY

1. **Auto-Seed Data Demo di Runtime API & SSR**
   - **Lokasi:** `src/app/api/dashboard/route.ts:16`, `src/app/api/keuangan/route.ts:15`, `src/app/api/transactions/route.ts:17,64`, `src/app/api/transactions/approvals/route.ts:16,33`, `src/app/api/transactions/reversals/route.ts:14`, `src/app/dashboard/page.tsx:23`, `src/modules/automation/automation-service.ts:174`, `src/modules/budgets/budget-service.ts:268`, `src/modules/integrations/sheets-workbook-service.ts:290`, `src/modules/intelligence/analytics-engine.ts:126,181`, `src/modules/intelligence/simulation-engine.ts:86`, `src/modules/members/member-service.ts:257`, `src/modules/reports/reporting-service.ts:85,107`.
   - **Masalah:** `TransactionService.ensureDemoLedgerSeeded()` dipanggil otomatis pada endpoint operasional dan laporan.
   - **Dampak:** Data demo dapat menyamar sebagai data keuangan nyata.
   - **Perbaikan:** Hapus seluruh pemanggilan `ensureDemoLedgerSeeded()` dari `src/app/` dan `src/modules/` setelah Prisma repositories diaktifkan; gunakan `prisma/seed.ts` (CLI) secara eksplisit saja.
   - **Pengujian:** Query `GET /api/transactions` pada DB kosong harus mengembalikan array kosong `[]`, bukan data demo.
2. **27 File Menggunakan `globalThis` In-Memory Store**
   - **Daftar file:** `webhook/route.ts`, `audit-logger.ts`, `auth-service.ts`, `staff-access.ts`, `automation-service.ts`, `encrypted-backup-service.ts`, `notification-service.ts`, `wita-scheduler-service.ts`, `budget-service.ts`, `debt-service.ts`, `internal-debt-service.ts`, `master-data.ts`, `fundraising-service.ts`, `google-drive-service.ts`, `pemuda-sheets-service.ts`, `sheets-workbook-service.ts`, `simulation-engine.ts`, `member-portal-token.ts`, `member-service.ts`, `offering-service.ts`, `program-service.ts`, `reporting-service.ts`, `telegram-auth.ts`, `telegram-bot-service.ts`, `cash-bank-service.ts`, `change-history-service.ts`, `transaction-service.ts`.
   - **Perbaikan:** Ganti satu per satu ke Prisma repository (prioritas: auth, transaksi, kas/bank, anggota, tabungan, iuran, fundraising, utang, internal debt, persembahan, telegram draft).
3. **Google Sheets & Google Drive Simulasi**
   - **Lokasi:** `src/modules/integrations/pemuda-sheets-service.ts`, `src/modules/integrations/google-drive-service.ts`
   - **Masalah:** Tidak ada paket `googleapis` di `package.json`. Sheets hanya menyimpan 16 tab (bukan 18) di `globalThis`. Drive hanya menghasilkan string fake ID `gdrive-${sha256.slice(0,12)}`.
   - **Perbaikan:** Pasang `googleapis`, gunakan kredensial service account, dan tulis log ke `google_sync_logs` / `drive_archives`.

---

## D. BELUM DIBUAT

1. **Halaman Dashboard Khusus Petugas (`/petugas/dashboard`) & Form Penugasan Anggota per Petugas di UI `/sistem/petugas`** (saat ini UI baru mendukung penugasan `assignedActivityIds` berbasis teks koma).
2. **Pemanggilan Telegram Bot API Nyata (`sendMessage`, `answerCallbackQuery`, `getFile`)** di `src/app/api/telegram/webhook/route.ts` untuk membalas chat & mengunduh foto struk OCR dari server Telegram.
3. **UI Penerbitan QR Code / Tautan Privat Anggota** di halaman `/anggota`.
4. **Export Excel (`.xlsx`) & PDF Server-Side Terverifikasi** untuk laporan mingguan WITA (saat ini belum terpasang library generator Excel/PDF di `package.json`).

---

## E. BUG DAN KERUSAKAN

1. **Potensi Ketidakcocokan Nama Model `FundraisingService` vs Prisma**
   - **Lokasi:** `src/modules/fundraising/fundraising-service.ts` vs `src/repositories/fundraising-repository.ts`
   - **Masalah:** Service lama masih memakai konsep `PledgeReceivableRecord` (`donorName`, `pledgedAmount`), sedangkan `prisma/schema.prisma` dan repository baru sudah memakai `FundraisingItemReceivable` (itemized `quantity × unitPrice`).
   - **Perbaikan:** Migrasikan `FundraisingService` & halaman `/keuangan/pencarian-dana` agar menggunakan skema itemized `FundraisingRepository`.
2. **Webhook Telegram Masih Menyimpan Deduplikasi `update_id` di RAM (`globalThis`)**
   - **Lokasi:** `src/app/api/telegram/webhook/route.ts:9-13`
   - **Perbaikan:** Panggil `TelegramRepository.registerUpdateOnce()` saat DB online agar deduplikasi bertahan lintas restart / multi-instance Vercel.

---

## F. CELAH KEAMANAN

1. **[HIGH] API Notifikasi Tanpa Autentikasi & Otorisasi**
   - **Lokasi:** `src/app/api/otomasi/notifikasi/route.ts`
   - **Bukti:** `GET` dan `POST` (`MARK_ALL_READ`, `MARK_READ`) sama sekali **tidak memanggil** `authorizeApiRequest` / `resolveApiSession`.
   - **Dampak:** Siapa pun di internet dapat membaca seluruh notifikasi (yang dapat berisi ringkasan nominal transaksi, draft Telegram, atau peringatan sistem) dan menandai semua notifikasi sebagai sudah dibaca.
   - **Perbaikan:** Tambahkan `authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS)` (atau `authorizeOwnerRequest(req)`) pada `GET` dan `POST`.
   - **Pengujian:** Request tanpa cookie ke `GET/POST /api/otomasi/notifikasi` wajib mengembalikan HTTP `401`.
2. **[MEDIUM] Fallback Lookup Nomor Telepon di Member Portal Masih Aktif**
   - **Lokasi:** `src/app/api/anggota-portal/route.ts`
   - **Masalah:** Meskipun sudah dibatasi rate limit (`10/5m`) dan menyamarkan nama pihak lain (`maskBuyerName`), nomor telepon masih bisa dipakai sebagai alternatif jika `portalToken` tidak dikirim.
   - **Dampak:** Bertentangan dengan prinsip ketat "jangan pernah menggunakan nomor telepon saja sebagai autentikasi" pada mode produksi.
   - **Perbaikan:** Nonaktifkan fallback phone-only di produksi (`NODE_ENV === "production"`) dan wajibkan `portalToken` (atau OTP).
3. **[MEDIUM] Fallback Secret Keys Hardcoded di Beberapa Modul**
   - **Lokasi:** `src/modules/auth/auth-service.ts` (signing secret fallback & `DEFAULT_SEED_PASSWORD` fallback), `src/modules/automation/encrypted-backup-service.ts` (fallback key AES-256-GCM), `src/modules/telegram/telegram-auth.ts` (`verifyWebhookSecret` mengizinkan secret kosong di non-prod).
   - **Perbaikan:** Throw error (fail-fast) bila environment variable rahasia tidak tersedia pada `NODE_ENV === "production"`.
4. **[LOW] `next.config.js` CSP Masih Memakai `'unsafe-eval'` dan `'unsafe-inline'`**
   - **Lokasi:** `next.config.js`
   - **Perbaikan:** Perketat CSP untuk produksi setelah seluruh bundle client diverifikasi.

---

## G. MASALAH DATABASE DAN MIGRATION

1. **Hanya 3 Panggilan Prisma Nyata di Runtime `src/` (Di Luar `src/repositories/`)**
   - `src/app/api/health/route.ts:13` (`SELECT 1`)
   - `src/app/api/sistem/route.ts:23` (`SELECT 1`)
   - `src/modules/audit/audit-logger.ts:100` (`prisma.auditLog.create`)
   - Seluruh 7 repository di `src/repositories/` sudah menggunakan Prisma dengan benar, tetapi belum di-inject ke API routes / service runtime.
2. **Migrasi `20261222000000_pemuda_gmim_complete_schema` Belum Diterapkan ke Supabase Live**
   - **Status:** `BLOCKED` dari environment sandbox (`P1001` koneksi keluar diblokir).
   - **Tindakan Pengguna:** Pastikan `DIRECT_URL` (port `5432`) dan `OWNER_INITIAL_PASSWORD` tersedia di `.env` lokal Anda, lalu jalankan `npx prisma migrate deploy` dan `npx tsx prisma/seed.ts`.

---

## H. MASALAH INTEGRASI EKSTERNAL

1. **Supabase PostgreSQL:** Belum dapat dijangkau dari sandbox (`P1001`). Perlu verifikasi di terminal lokal/Vercel dengan `DATABASE_URL` (pooler 6543) & `DIRECT_URL` (direct 5432).
2. **Telegram Bot API:** Webhook siap (`ANYONE_DRAFT` + deduplikasi), tetapi belum mengirim balasan HTTP ke `api.telegram.org` dan belum mengunduh foto struk (`getFile`). Membutuhkan kredensial produksi (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `OWNER_TELEGRAM_ID`).
3. **AI Provider (Hybrid):** `.env.example` mendukung `GEMINI_API_KEY` dan `OLLAMA_BASE_URL`, namun `receipt-ocr-service.ts` hanya memanggil Gemini API secara opsional (belum ada adapter terpadu untuk Ollama).
4. **Google Sheets & Google Drive:** Paket `googleapis` belum terpasang di `package.json` dan kredensial service account belum dikonfigurasi.

---

## I. DAFTAR PEKERJAAN BERDASARKAN PRIORITAS

### Prioritas 1 — Keamanan Mendesak (Dapat Dikerjakan Langsung Tanpa DB Live)
1. Lindungi `src/app/api/otomasi/notifikasi/route.ts` dengan `authorizeApiRequest` / `authorizeOwnerRequest`.
2. Fail-fast untuk secret kosong (`AUTH_SECRET`, `BACKUP_ENCRYPTION_KEY`, `TELEGRAM_WEBHOOK_SECRET`) pada produksi.
3. Nonaktifkan fallback lookup nomor telepon saja di `POST /api/anggota-portal` untuk `NODE_ENV === "production"`.
4. Tambahkan pemeriksaan `StaffAccessService` di API route operasional (`/api/pencarian-dana`, `/api/anggota`, `/api/utang`, `/api/persembahan`).

### Prioritas 2 — Database Live & Penghapusan In-Memory
5. Jalankan `npx prisma migrate deploy` & `npx tsx prisma/seed.ts` di Supabase (oleh pemilik proyek secara lokal).
6. Hubungkan seluruh service (`src/modules/`) dan API routes ke repository di `src/repositories/`.
7. Hapus seluruh pemanggilan `TransactionService.ensureDemoLedgerSeeded()` dari API routes dan dashboard SSR.
8. Tambahkan integration test dengan `TEST_DATABASE_URL` PostgreSQL terpisah.

### Prioritas 3 — Penyelesaian Fitur Operasional & UI
9. Perbarui `/login` agar mengarahkan petugas sesuai `STAFF_DEFAULT_REDIRECT`.
10. Tambahkan UI penerbitan/pencabutan QR & `portalToken` di `/anggota`, serta input token di `/anggota-portal`.
11. Lengkapi UI penugasan anggota (`assignedMemberIds`) di `/sistem/petugas`.
12. Samakan `FundraisingService` & UI `/keuangan/pencarian-dana` ke model itemized `qty × unitPrice`.

### Prioritas 4 — Integrasi Eksternal & Pelaporan
13. Implementasikan panggilan `api.telegram.org` (`sendMessage`, `answerCallbackQuery`, `getFile`) pada webhook Telegram.
14. Pasang `googleapis` dan hubungkan `pemuda-sheets-service.ts` (18 tab) + `google-drive-service.ts`.
15. Pasang library export Excel/PDF untuk laporan mingguan WITA.

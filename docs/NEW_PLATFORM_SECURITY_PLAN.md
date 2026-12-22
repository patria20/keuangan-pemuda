# NEW PLATFORM SECURITY PLAN
## Church Finance Intelligence Platform

---

## 1. Prinsip Keamanan Inti

1. **Zero Trust di Lapisan API:** Tidak ada kontrol akses yang hanya bergantung pada menyembunyikan tombol di UI. Semua endpoint dan Server Action memverifikasi sesi dan hak akses RBAC di server.
2. **Least Privilege & Separation of Duties:** Pembuat transaksi tidak boleh menyetujui transaksi bernilai besar miliknya sendiri (*Two-Person Rule*).
3. **Perlindungan Data Jemaat (PII):** Data tabungan, perpuluhan pribadi, dan kontak jemaat hanya dapat diakses oleh peran yang berwenang dan disensor (*redacted*) sebelum dikirim ke AI.
4. **Zero Hard Delete & Immutable Audit:** Data transaksi yang sudah diposting dan catatan `AuditLog` tidak dapat dihapus atau dimodifikasi diam-diam.

---

## 2. Autentikasi & Manajemen Sesi

- **Hashing Password:** Menggunakan `argon2` atau `bcryptjs` (pustaka kriptografi standar; dilarang membuat implementasi kripto sendiri).
- **Sesi:** Token sesi acak kriptografis disimpan ter-hash di tabel PostgreSQL `Session` dengan masa berlaku (*expiration*) dan dukungan *instant revocation* (pencabutan sesi seketika).
- **Cookie Security:** `HttpOnly`, `Secure` (di produksi HTTPS), `SameSite=Lax`.
- **Proteksi Brute Force:** *Rate limiting* pada endpoint login + kebijakan penguncian akun sementara (*account lockout*) setelah percobaan gagal berulang, tercatat di `AuditLog`.
- **MFA Opsional:** Dukungan TOTP atau verifikasi OTP sekunder via Telegram untuk peran sensitif (`SUPER_ADMIN`, `TREASURER`, `APPROVER`).

---

## 3. Role-Based Access Control (RBAC)

Mengakomodasi peran standar enterprise dan memetakan peran legacy:
1. `SUPER_ADMIN` — Konfigurasi sistem, manajemen user/role, backup/restore.
2. `SYSTEM_ADMIN` — Pemeliharaan teknis, kesehatan database, integrasi.
3. `FINANCE_ADMIN` — Pengelolaan master data keuangan (COA, kategori, pos dana).
4. `TREASURER` (pemetaan dari `HEAD_TREASURER`) — Pencatatan, transfer, rekonsiliasi, persetujuan tingkat 1/2.
5. `FINANCE_REVIEWER` — Pemeriksaan draft dan kelengkapan bukti transaksi.
6. `APPROVER` (pemetaan dari `PASTOR`) — Persetujuan pengeluaran di atas ambang batas & dana darurat.
7. `AUDITOR` (pemetaan dari `READONLY_AUDITOR`) — Akses baca penuh ke laporan, transaksi, dan `AuditLog`.
8. `DEPARTMENT_MANAGER` (pemetaan dari `DEPT_TREASURER`) — Pengajuan anggaran & draft pengeluaran departemen/komisi.
9. `MEMBER` — Melihat ringkasan warta publik & data tabungan/iuran pribadinya sendiri (*IDOR-protected*).

---

## 4. Keamanan Aplikasi, Integrasi & AI

- **Aplikasi Web:** Proteksi SQL Injection (parameterized queries via Prisma), XSS (escaping React + CSP headers), CSRF (origin/token check), IDOR (validasi kepemilikan `memberId` di server), serta validasi upload berkas (ekstensi, ukuran, MIME type).
- **Telegram Bot:** Verifikasi header `X-Telegram-Bot-Api-Secret-Token`, whitelist `telegramUserId` aktif di database, rate limit per user, dan tanpa pengiriman PII jemaat ke grup publik.
- **AI Assistant:** Mode **Read-Only Mutlak**. Prompt sistem memisahkan instruksi dari data pengguna untuk mencegah *Prompt Injection*; AI hanya menerima ringkasan angka agregat dan dilarang mengeksekusi mutasi database atau menyetujui transaksi.
- **Rahasia & Konfigurasi:** Seluruh secret (`DATABASE_URL`, `AUTH_SECRET`, `TELEGRAM_BOT_TOKEN`, dll.) disimpan di `.env` (tidak pernah di-commit ke Git atau disimpan di tabel konfigurasi UI).

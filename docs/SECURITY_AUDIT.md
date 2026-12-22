# SECURITY AUDIT — PEMUDA GMIM FINANCE (v3.0)

**Tanggal Audit:** 22 Desember 2026

> [!CAUTION]
> Dokumen `SECURITY_AUDIT.md` sebelumnya hanya berisi 6 baris klaim positif dan tidak mencatat risiko aktual yang ditemukan pada kode sumber. Dokumen ini menggantikannya dengan temuan berbasis bukti.

## Daftar Temuan Keamanan (Diurutkan dari Risiko Tertinggi)

### 1. [CRITICAL] Hardcoded Default Password Ditampilkan di Halaman Login Publik
- **Bukti:** `src/app/login/page.tsx:198` menampilkan teks `GerejaAman2026!` secara langsung di UI.
- **Bukti Pendukung:** `src/modules/auth/auth-service.ts:109` menggunakan fallback `process.env.DEFAULT_SEED_PASSWORD || "GerejaAman2026!"`.
- **Dampak:** Siapa pun yang mengakses `/login` mengetahui kata sandi default untuk akun `superadmin`, `bendahara`, dll.
- **Solusi:** Hapus teks password dari UI, wajibkan `OWNER_INITIAL_PASSWORD` dari env saat seeding DB, dan paksa ganti password pada login pertama.

### 2. [CRITICAL] Fallback Dev Auth Mengizinkan Header Spoofing & Default ke `TREASURER`
- **Bukti:** `src/lib/api-auth.ts:52-74` menerima header `x-user-role` / `x-user-id` jika `NODE_ENV !== "production"` atau `ALLOW_DEV_DEFAULT_SESSION === "true"`, dan jika tidak ada cookie maupun header, otomatis mengembalikan sesi `TREASURER`.
- **Dampak:** Risiko bypass otorisasi jika `ALLOW_DEV_DEFAULT_SESSION` salah dikonfigurasi di staging/produksi; juga menyembunyikan bug auth saat pengujian lokal.
- **Solusi:** Hapus default fallback ke `TREASURER` di luar unit test eksplisit dan gunakan sesi database Supabase/PostgreSQL.

### 3. [HIGH] Member Portal Tanpa Autentikasi / OTP / Rate Limiting
- **Bukti:** `src/app/api/anggota-portal/route.ts:16-86` menerima `POST { phoneNumber }` tanpa OTP/PIN/session dan tanpa rate limiting.
- **Dampak:** Enumeration nomor telepon memungkinkan siapa pun melihat saldo tabungan, iuran, dan riwayat pembayaran anggota lain, serta `donorName` pada `publicFundraising`.
- **Solusi:** Tambahkan rate limiting ketat, verifikasi OTP/kode akses unik anggota (atau token privat per anggota), dan sembunyikan nama donatur jika tidak diizinkan publik.

### 4. [HIGH] Fallback Secret Keys Hardcoded
- **Bukti:**
  - `src/modules/auth/auth-service.ts:51-55`: fallback HMAC secret `"church_finance_dev_signing_key_do_not_use_in_prod_without_env"`.
  - `src/modules/automation/encrypted-backup-service.ts:53`: fallback enkripsi AES-256-GCM `"PemudaGMIM-Backup-Key-2026-DevOnly"`.
  - `src/modules/telegram/telegram-auth.ts:61-65`: `verifyWebhookSecret` mengembalikan `true` jika `TELEGRAM_WEBHOOK_SECRET` kosong pada non-production.
- **Solusi:** Fail-fast (throw error saat startup produksi) bila `AUTH_SECRET`, `BACKUP_ENCRYPTION_KEY`, atau `TELEGRAM_WEBHOOK_SECRET` tidak diset.

### 5. [HIGH] Sesi & Rate Limiter In-Memory Tidak Bekerja Multi-Instance (Vercel)
- **Bukti:** `src/modules/auth/auth-service.ts` (`sessionsStore` di `globalThis`), `src/modules/auth/rate-limiter.ts` (`Map` lokal), `src/modules/telegram/telegram-auth.ts` (`rateBucket` di `globalThis`).
- **Dampak:** Logout/revokasi sesi dan rate limit brute-force tidak konsisten antar instance serverless Vercel.
- **Solusi:** Simpan sesi di tabel `sessions` PostgreSQL dan gunakan Upstash Redis/DB untuk rate limit.

### 6. [MEDIUM] CSP Header Mengizinkan `'unsafe-eval'` dan `'unsafe-inline'`
- **Bukti:** `next.config.js:21`.
- **Solusi:** Perketat `script-src` pada produksi menggunakan nonce atau menghapus `'unsafe-eval'`.

### 7. [MEDIUM] Proteksi `internal_owner_debts` Belum Teruji di Level Database (RLS)
- **Bukti:** `src/app/api/utang-internal/route.ts` memeriksa role di level route, tetapi tabel `internal_owner_debts` belum punya RLS dan belum dipakai oleh service.
- **Solusi:** Aktifkan RLS deny-all untuk non-service-role di Supabase dan enforce `OWNER` only di server layer.

### 8. [LOW] Telegram Webhook Kurang Idempotency `update_id`
- **Bukti:** `src/app/api/telegram/webhook/route.ts` tidak menyimpan atau mengecek `body.update_id`.
- **Dampak:** Retry webhook Telegram dapat menghasilkan draft duplikat.

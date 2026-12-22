# MILESTONE 2 — SECURITY DESIGN
## Church Finance Intelligence Platform

---

## 1. Kebijakan Keamanan Arsitektur

Platform menerapkan prinsip **Defense in Depth** dan **Zero Trust** pada setiap interaksi server.

### A. Autentikasi Pengguna
- **Password Hashing:** Menggunakan pustaka kriptografi native Node.js `crypto.scrypt` (rekomendasi resmi OWASP) dengan salt acak 16-byte (32-karakter hex) dan perbandingan *constant-time* (`crypto.timingSafeEqual`) untuk menangkal serangan *timing attack*.
- **Brute Force & Lockout:** Menerapkan *sliding window rate limiter* (maksimal 5 percobaan gagal per 15 menit). Akun dikunci sementara jika melebihi ambang batas.

### B. Manajemen Sesi
- **Token Sesi Kriptografis:** Dihasilkan via `crypto.randomBytes(32)` (64 karakter hex tak tertebak).
- **Atribut Cookie Aman:**
  - `HttpOnly: true` (mencegah pencurian token oleh serangan XSS di browser).
  - `Secure: true` (hanya dikirim melalui HTTPS di lingkungan produksi).
  - `SameSite: Lax` (mencegah eksploitasi Cross-Site Request Forgery / CSRF).
  - `Path: /` dengan masa kedaluwarsa (*expiration*) terukur (default: 12 jam).
- **Pencabutan Sesi Seketika (*Instant Revocation*):** Super Admin dapat mencabut seluruh sesi pengguna aktif dengan mengubah `is_active=false` pada basis data.

### C. Otorisasi Sisi Server (Server-Side RBAC)
- Otorisasi TIDAK PERNAH hanya mengandalkan penyembunyian tombol di antarmuka frontend.
- Setiap aksi, Server Action, dan endpoint API memverifikasi izin secara eksplisit melalui `assertPermission(user.role, permission)`.

### D. Sanitasi Jejak Audit (Audit Trail Sanitization)
- Catatan `audit_logs` menyensor otomatis kolom sensitif (`password`, `passwordHash`, `sessionToken`, `secret`, `privateKey`, `otp`) sebelum disimpan ke database, mencegah kebocoran kredensial dalam log forensik.

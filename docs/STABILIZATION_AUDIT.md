# STABILIZATION AUDIT REPORT
## Church Finance Intelligence Platform

**Tanggal Audit:** 06 Desember 2026  
**Scope:** Stabilisasi build Next.js, Vitest timeouts, `audit-logger.ts`, `AuthService`, Prisma & PostgreSQL connectivity.

---

## 1. Temuan Audit Berbasis Bukti Eksekusi

### A. Konfigurasi Proyek & App Router (`package.json`, `next.config.js`, `tsconfig.json`, `src/app/`)
- `package.json`: Next.js `^15.2.1` (terpasang `15.5.29`), React `19.0.0`, Prisma `^6.4.1`, Vitest `^3.0.7` (terpasang `3.2.7`).
- `tsconfig.json`: `strict: true`, path alias `@/* -> ./src/*`, `noEmit: true`.
- `src/app/`: Menggunakan App Router murni. Tidak ada direktori `pages/` maupun `src/pages/`.
- **Temuan Kritis App Router**:
  - `src/app/not-found.tsx` **belum ada** (`False`) dan `src/app/global-error.tsx` **belum ada** (`False`).
  - Saat Next.js 15 App Router melakukan optimasi build atau terdapat cache `.next` yang tidak sinkron, ketiadaan `not-found.tsx` / `global-error.tsx` dapat memicu fallback internal ke `/_document` dan menghasilkan `PageNotFoundError: Cannot find module for page: /_document`.

### B. Database & Docker (`docker-compose.yml`, `.env`, `src/lib/prisma.ts`)
- `docker-compose.yml` sudah benar: `postgres:16-alpine`, container `church_finance_db`, port `5432:5432`, volume `pgdata`, healthcheck `pg_isready -U church_admin -d church_finance_db`.
- Pemeriksaan Docker Daemon (`docker ps -a`): gagal terhubung ke `//./pipe/dockerDesktopLinuxEngine` (*The system cannot find the file specified*) — artinya **Docker Desktop daemon tidak sedang berjalan pada host Windows**.
- Pemeriksaan Port `localhost:5432`: `TcpTestSucceeded: False`.
- **Kesimpulan Database**: Konfigurasi `docker-compose.yml` & Prisma schema valid, namun engine database tidak aktif karena Docker Desktop daemon belum dijalankan di mesin host.

### C. Root Cause Vitest Timeouts (`audit-logger.ts`, `AuthService`, `AuditIntegrationService`)
- `src/modules/audit/audit-logger.ts` memanggil `await prisma.auditLog.create(...)` pada **setiap** pemanggilan `recordAuditLog()` selama `process.env.DATABASE_URL` terisi.
- Ketika PostgreSQL `localhost:5432` tidak aktif:
  - Setiap `prisma.auditLog.create()` mencoba membuka koneksi TCP baru (IPv6 `::1` dan IPv4 `127.0.0.1`), memicu `Can't reach database server at localhost:5432` berulang kali.
  - Pada `enterprise-modules.test.ts` (`authenticates valid user with scrypt...`, tercatat `1199ms` per pemanggilan) dan `modular-services.test.ts` (`AuditIntegrationService`, memanggil 3x `recordAuditLog` berurutan), total waktu koneksi gagal berulang + cold start Prisma binary dapat melampaui batas timeout default Vitest (`5000ms`), menyebabkan error **Test timed out in 5000ms**.
- Selain itu, di lingkungan `NODE_ENV === "test"` (Vitest), `.env` tetap terbaca oleh Vitest sehingga `process.env.DATABASE_URL` menunjuk ke database dev (`church_finance_db`), bukan database test terisolasi atau mode non-DB test.

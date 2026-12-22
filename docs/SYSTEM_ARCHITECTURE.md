# Arsitektur Sistem — Pemuda GMIM Finance

1. **Presentation Layer (Next.js App Router):** Server Components sebagai default untuk pembacaan data cepat, Client Components ringan untuk form interaktif, grafik Recharts, dan tabel TanStack Table.
2. **API & Security Layer:** Route Handlers (`src/app/api/*`) dengan verifikasi sesi HttpOnly HMAC, RBAC/Single-Owner guard, rate limiting, dan validasi Zod.
3. **Domain Service Layer (`src/modules/*`):** Pemisahan tanggung jawab antara transaksi, jurnal double-entry, kas/bank/e-wallet, persembahan terpisah, tabungan/iuran, fundraising/piutang, utang, Telegram AI, Google Sheets 16-tab sync, dan backup terenkripsi AES-256-GCM.
4. **Data & Archive Layer:** PostgreSQL + Prisma sebagai sumber data utama; Google Sheets sebagai buku keuangan otomatis; Google Drive & arsip terenkripsi sebagai cadangan dokumen.

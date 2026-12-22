# Laporan Performa — Pemuda GMIM Finance

- **Next.js App Router:** Server Components untuk pembacaan awal dashboard; Client Components ringan untuk interaksi form, Recharts, dan TanStack Table v8.
- **Optimasi:** Pagination pada tabel transaksi, cache-control `no-store` hanya pada endpoint mutasi/live, tidak ada polling berulang, dan fallback aman saat database lokal belum aktif.

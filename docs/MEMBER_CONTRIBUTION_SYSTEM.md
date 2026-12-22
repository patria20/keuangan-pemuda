# Sistem Tabungan & Iuran Anggota Pemuda

- **Service & UI:** `src/modules/members/member-service.ts`, `src/app/api/anggota/route.ts`, `src/app/anggota/tabungan/page.tsx`, dan `src/app/anggota/iuran-pemuda/page.tsx`.
- **Tabungan Anggota:** Dicatat sebagai kewajiban pengembalian (akun `2101` / `2103`), bukan pendapatan organisasi. Mendukung saldo per anggota, setoran, penarikan, riwayat mutasi, dan saldo keseluruhan.
- **Iuran Anggota:** Mendukung program iuran, target per anggota, pembayaran bertahap, sisa tagihan, rekap anggota, dan transparansi status (`BELUM_LUNAS`, `SEBAGIAN`, `LUNAS`).

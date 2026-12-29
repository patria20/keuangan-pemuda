# ZERO-DATA TEST PLAN — GMIM FINANCE AI

Urutan pengujian aman dari database kosong (gunakan database testing terpisah, bukan data produksi):

1. **Inisialisasi Schema & Seed:** Jalankan `npx prisma migrate deploy` dan `npx tsx prisma/seed.ts`. Verifikasi tabel `users`, `accounts`, `funds`, `cash_bank_accounts`, `categories`, dan `schedule_configs`.
2. **Autentikasi OWNER:** Login `/login` dengan `OWNER_USERNAME` & `OWNER_INITIAL_PASSWORD`; verifikasi penolakan password salah & akses `/api/otomasi/notifikasi` tanpa cookie (`401`).
3. **Transaksi Inti:** Catat pemasukan Rp500.000 (Kas), pengeluaran Rp150.000 (Kas), transfer Rp100.000 (Kas → Bank). Verifikasi saldo Kas = Rp250.000, Bank = Rp100.000, total likuiditas tetap Rp350.000.
4. **Duplikasi & Saldo Kurang:** Kirim idempotency key sama (harus terdeduplikasi) & coba pengeluaran melebihi saldo (harus ditolak).
5. **Reversal:** Batalkan pengeluaran Rp150.000; verifikasi saldo kembali Rp400.000 dan histori transaksi awal tidak hilang.
6. **Persembahan & Tabungan:** Catat persembahan ibadah & setoran tabungan anggota; pastikan keduanya **tidak** masuk ke pendapatan operasional.
7. **Fundraising & Piutang:** Buat kegiatan, catat 20 × Rp5.000 (Rp100.000), bayar sebagian Rp40.000; verifikasi sisa piutang Rp60.000 dan kas diterima hanya Rp40.000.
8. **Privasi Utang Internal & Portal Anggota:** Verifikasi anggota/petugas ditolak (`403`) di `/api/utang-internal` dan token portal yang dicabut ditolak (`401`).
9. **Telegram & AI:** Kirim `/menu`, `/saldo`, `/pengingat`, dan draft non-OWNER (tidak boleh ada tombol konfirmasi).

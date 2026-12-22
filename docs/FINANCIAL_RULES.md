# Aturan Akuntansi & Integritas Keuangan — Pemuda GMIM Finance

1. **Single-Owner Finality:** Tidak ada transaksi resmi yang masuk ke pembukuan sebelum konfirmasi OWNER. Draft Telegram tidak pernah mengubah saldo.
2. **Double-Entry & Zero Hard Delete:** Setiap transaksi resmi menghasilkan jurnal seimbang (`Debit === Credit`). Pembatalan atau koreksi transaksi resmi hanya dilakukan melalui `ReversalService` (counter-entry) dengan audit trail.
3. **Pemisahan Persembahan Ibadah:** Persembahan dicatat di `OfferingService` terpisah dan **tidak pernah** ditambahkan ke saldo Kas Pemuda.
4. **Tabungan Anggota = Liabilitas:** Setoran tabungan anggota dicatat sebagai kewajiban pengembalian (`2101`), bukan pendapatan bebas.
5. **Piutang & Fundraising:** Janji pembayaran (`pledge`) tidak menambah saldo kas sebelum uang benar-benar diterima.
6. **Validasi Likuiditas:** Pengeluaran dan penarikan tabungan divalidasi terhadap saldo rekening sumber sebelum diposting.

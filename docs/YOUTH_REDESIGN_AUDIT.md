# Audit Redesign Aplikasi Keuangan Pemuda (Church Youth Finance)

Tanggal: 6 Desember 2026
Status Build Awal: `npm run build` PASS (60/60 routes), `npx tsc --noEmit` PASS, `npx vitest run` PASS.

## 1. Pemetaan 11 Fitur Wajib Keuangan Pemuda

| No | Fitur Wajib | Route Saat Ini | Status Audit & Rencana Redesign |
|---|---|---|---|
| 1 | Dashboard keuangan | `/dashboard` | Upgrade ke Server Component + KPI cards, Saldo Wallet Grid (Kas, Bank, E-Wallet), Cash Flow Recharts, Quick Access, Recent Transactions TanStack Table |
| 2 | Pemasukan | `/transaksi/pemasukan` | Sederhanakan form pencatatan pemasukan pemuda (langsung tercatat / tanpa approval berjenjang), tetap double-entry |
| 3 | Pengeluaran | `/transaksi/pengeluaran` | Sederhanakan form pencatatan pengeluaran (langsung tercatat untuk 1–3 bendahara, tetap validasi saldo kas/bank & double-entry) |
| 4 | Transfer kas, bank, e-wallet | `/transaksi/transfer` | Dukung akun Kas Tunai, Bank, dan E-Wallet / QRIS Pemuda; transfer netral terhadap laba/rugi |
| 5 | Tabungan anggota | `/anggota/tabungan` | Kelola setoran & penarikan tabungan anggota (kewajiban `2101` / `2103`) dalam UI modern & cepat |
| 6 | Riwayat transaksi | `/transaksi` | Upgrade tabel menggunakan `@tanstack/react-table` (search, filter tipe/status/akun, sort, pagination, detail drawer, reversal) |
| 7 | Kategori dan anggaran | `/perencanaan/anggaran-bulanan` & `/keuangan/kas-bank` | Konsolidasikan pengelolaan kategori, akun kas/bank/e-wallet, dan anggaran bulanan pemuda |
| 8 | Laporan keuangan | `/laporan/aktivitas` (+ `/laporan/arus-kas`, `/laporan/tabungan-anggota`) | Tampilan laporan bersih siap cetak/ekspor CSV/PDF dengan konsistensi akuntansi penuh |
| 9 | Simulasi anggaran | `/intelligence/simulasi` | Simulasi skenario anggaran pemuda interaktif berbasis data real |
| 10 | Backup dan restore | `/sistem/backup-restore` | Ekspor JSON/CSV, verifikasi integritas & restore snapshot dengan konfirmasi aman |
| 11 | Pengaturan | `/sistem/pengaturan-gereja` (+ `/sistem/pengguna`) | Pengaturan profil pelayanan pemuda, preferensi tampilan (light/dark), dan manajemen 1–3 pengguna |

## 2. Catatan Arsitektur & Batasan

- **Skema & Mesin Akuntansi Dipertahankan:** `prisma/schema.prisma`, `JournalService`, `ReversalService`, `FinancialIntegrityEngine`, `Decimal(19,2)`, double-entry `Debit === Credit`, dan aturan zero hard delete tetap utuh.
- **Navigasi Fokus:** Sidebar dirampingkan menjadi menu inti Keuangan Pemuda (11 modul utama) agar bersih dan tidak membebani pengguna dengan kompleksitas ERP yang tidak diperlukan, sementara rute API dan modul backend yang ada tetap kompatibel.
- **Design System Baru:**
  - Deep Navy: `#12243A`
  - Emerald: `#16866A`
  - Soft Gray: `#F3F6F8`
  - White: `#FFFFFF`
  - Gold: `#D5A64A`
- **TanStack Table:** Memasang `@tanstack/react-table` untuk tabel riwayat transaksi dan aktivitas terbaru yang responsif, tersortir, dan terfilter dengan baik.

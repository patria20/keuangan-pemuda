# MASTER FEATURE COMPLETION MATRIX
## Church Finance Intelligence Platform

**Tanggal Audit:** 06 Desember 2026  
**Klasifikasi Status:**
- `COMPLETE`: Backend, validasi, RBAC, UI terhubung penuh, dan teruji.
- `NEEDS FIXES`: Sudah ada UI & backend parsial, namun belum terhubung atau masih memakai data/simulasi statis.
- `NOT IMPLEMENTED`: Belum ada halaman dan/atau backend modul.

| Grup | ID Menu | Nama Menu | Rute | Status Saat Audit | Catatan Audit Aktual |
|---|---|---|---|---|---|
| **A. DASHBOARD** | `overview` | Ringkasan Keuangan | `/dashboard` | `NEEDS FIXES` | Ada UI & `DashboardService`, tapi masih disuplai `sampleTransactions` statis; baru 4 KPI; belum ada custom date range & tabel transaksi terbaru. |
| A | `analysis` | Analisis Keuangan | `/dashboard/analisis` | `NOT IMPLEMENTED` | Belum ada halaman & route. |
| A | `health` | Kondisi Keuangan | `/dashboard/kondisi` | `NOT IMPLEMENTED` | Belum ada halaman & skor kesehatan finansial. |
| **B. TRANSAKSI** | `tx-all` | Semua Transaksi | `/transaksi` | `NEEDS FIXES` | Halaman ada, tapi `isAvailable: false`, belum dibungkus `AppShell`, dan memakai `INITIAL_TRANSACTIONS` lokal. |
| B | `tx-income` | Pemasukan | `/transaksi/pemasukan` | `NEEDS FIXES` | Form tervalidasi ada, tapi submit masih `setTimeout` palsu, belum hit `POST /api/transactions`. |
| B | `tx-expense` | Pengeluaran | `/transaksi/pengeluaran` | `NEEDS FIXES` | Form tervalidasi ada, tapi submit masih `setTimeout` palsu, belum hit `POST /api/transactions`. |
| B | `tx-transfer` | Transfer Antar Kas | `/transaksi/transfer` | `NEEDS FIXES` | Form ada, tapi submit masih `setTimeout` palsu, belum hit `POST /api/transactions`. |
| B | `tx-approval` | Persetujuan Transaksi | `/transaksi/persetujuan` | `NEEDS FIXES` | UI antrean ada, tapi memakai `DEMO_PENDING` lokal, belum hit `/api/transactions/approvals`. |
| B | `tx-journal` | Jurnal Keuangan | `/transaksi/jurnal` | `NOT IMPLEMENTED` | Belum ada halaman penampil Jurnal Umum & Batch Double-Entry. |
| **C. KEUANGAN GEREJA** | `offerings` | Persembahan | `/keuangan/persembahan` | `NOT IMPLEMENTED` | Belum ada halaman persembahan & persepuluhan. |
| C | `fundraising` | Pencarian Dana | `/keuangan/pencarian-dana` | `NOT IMPLEMENTED` | Belum ada halaman penggalangan dana / campaign. |
| C | `restricted-funds` | Dana Terikat | `/keuangan/dana-terikat` | `NOT IMPLEMENTED` | Belum ada halaman pengelolaan dana terikat (pembangunan, diakonia, misi). |
| C | `operational-funds` | Dana Operasional | `/keuangan/dana-operasional` | `NOT IMPLEMENTED` | Belum ada halaman dana operasional & COA/Buku Besar. |
| C | `cash-bank` | Kas dan Bank | `/keuangan/kas-bank` | `NOT IMPLEMENTED` | `CashBankService` ada di backend, namun belum ada UI & API route + rekonsiliasi bank. |
| **D. KEUANGAN ANGGOTA** | `member-data` | Data Anggota | `/anggota` | `NOT IMPLEMENTED` | Belum ada model/service/UI data anggota jemaat. |
| D | `member-savings` | Tabungan Anggota | `/anggota/tabungan` | `NOT IMPLEMENTED` | Belum ada modul liabilitas tabungan anggota (Akun 2101). |
| D | `member-dues` | Iuran Pemuda | `/anggota/iuran-pemuda` | `NOT IMPLEMENTED` | Belum ada modul iuran komisi/pemuda (Akun 2103). |
| D | `member-obligations` | Kewajiban Anggota | `/anggota/kewajiban` | `NOT IMPLEMENTED` | Belum ada modul kewajiban & komitmen anggota. |
| D | `member-history` | Riwayat Pembayaran | `/anggota/riwayat-pembayaran` | `NOT IMPLEMENTED` | Belum ada modul histori pembayaran anggota. |
| **E. KEGIATAN & PROGRAM** | `act-list` | Daftar Kegiatan | `/kegiatan` | `NOT IMPLEMENTED` | Belum ada manajemen program & kegiatan gereja. |
| E | `act-budgets` | Anggaran Kegiatan | `/kegiatan/anggaran` | `NOT IMPLEMENTED` | Belum ada anggaran per kegiatan. |
| E | `act-realization` | Realisasi Kegiatan | `/kegiatan/realisasi` | `NOT IMPLEMENTED` | Belum ada realisasi vs anggaran kegiatan. |
| E | `act-lpj` | Pertanggungjawaban | `/kegiatan/lpj` | `NOT IMPLEMENTED` | Belum ada modul LPJ kegiatan & uang muka panitia. |
| **F. PERENCANAAN KEUANGAN** | `plan-annual` | Anggaran Tahunan | `/perencanaan/anggaran-tahunan` | `NOT IMPLEMENTED` | Model `Budget` ada di Prisma, belum ada service CRUD/approval & UI. |
| F | `plan-monthly` | Anggaran Bulanan | `/perencanaan/anggaran-bulanan` | `NOT IMPLEMENTED` | Belum ada breakdown anggaran bulanan & varians. |
| F | `plan-allocation` | Alokasi Dana | `/perencanaan/alokasi-dana` | `NOT IMPLEMENTED` | Belum ada halaman alokasi dana antar pos. |
| F | `plan-expense` | Rencana Pengeluaran | `/perencanaan/rencana-pengeluaran` | `NOT IMPLEMENTED` | Belum ada rencana pengeluaran terjadwal. |
| F | `plan-needs` | Kebutuhan Keuangan | `/perencanaan/kebutuhan-keuangan` | `NOT IMPLEMENTED` | Belum ada daftar kebutuhan & cash flow planning. |
| **G. FINANCIAL INTELLIGENCE** | `intel-sim` | Pusat Simulasi | `/intelligence/simulasi` | `NOT IMPLEMENTED` | Belum ada Simulation Engine. |
| G | `intel-whatif` | What-If Analysis | `/intelligence/what-if` | `NOT IMPLEMENTED` | Belum ada What-If interaktif. |
| G | `intel-scenarios` | Perbandingan Skenario | `/intelligence/skenario` | `NOT IMPLEMENTED` | Belum ada penyimpanan & komparasi skenario. |
| G | `intel-forecast` | Proyeksi Keuangan | `/intelligence/proyeksi` | `NOT IMPLEMENTED` | Belum ada forecasting 3/6/12 bulan + confidence interval. |
| G | `intel-risk` | Analisis Risiko | `/intelligence/risiko` | `NOT IMPLEMENTED` | Belum ada Early Warning System & Risk Scoring. |
| G | `intel-ai` | Rekomendasi AI | `/intelligence/rekomendasi-ai` | `NOT IMPLEMENTED` | Belum ada AI Financial Advisor grounded ke data nyata. |
| **H. LAPORAN DAN AUDIT** | `rep-income` | Laporan Pemasukan | `/laporan/pemasukan` | `NOT IMPLEMENTED` | Belum ada laporan & ekspor CSV/XLSX/Print-PDF. |
| H | `rep-expense` | Laporan Pengeluaran | `/laporan/pengeluaran` | `NOT IMPLEMENTED` | Belum ada. |
| H | `rep-cashflow` | Laporan Arus Kas | `/laporan/arus-kas` | `NOT IMPLEMENTED` | Belum ada. |
| H | `rep-activity` | Laporan Aktivitas | `/laporan/aktivitas` | `NOT IMPLEMENTED` | Belum ada (ISAK 35 Statement of Activities). |
| H | `rep-trialbalance` | Neraca Saldo | `/laporan/neraca-saldo` | `NOT IMPLEMENTED` | Belum ada (Trial Balance & Neraca). |
| H | `rep-ledger` | Buku Besar | `/laporan/buku-besar` | `NOT IMPLEMENTED` | Belum ada (General Ledger). |
| H | `rep-restricted` | Laporan Dana Terikat | `/laporan/dana-terikat` | `NOT IMPLEMENTED` | Belum ada. |
| H | `rep-savings` | Laporan Tabungan Anggota | `/laporan/tabungan-anggota` | `NOT IMPLEMENTED` | Belum ada. |
| H | `rep-budget` | Laporan Anggaran | `/laporan/anggaran` | `NOT IMPLEMENTED` | Belum ada. |
| H | `rep-audit` | Audit Trail | `/laporan/audit-trail` | `NOT IMPLEMENTED` | Belum ada UI Audit Log Center. |
| **I. OTOMASI** | `auto-telegram` | Bot Telegram | `/otomasi/telegram` | `NOT IMPLEMENTED` | Belum ada service Telegram Bot & command handler. |
| I | `auto-notifications` | Notifikasi | `/otomasi/notifikasi` | `NOT IMPLEMENTED` | Belum ada pusat notifikasi otomatis. |
| I | `auto-schedule` | Jadwal Laporan | `/otomasi/jadwal` | `NOT IMPLEMENTED` | Belum ada penjadwalan laporan. |
| I | `auto-rules` | Automasi Keuangan | `/otomasi/aturan` | `NOT IMPLEMENTED` | Belum ada aturan automasi & sinkronisasi Google Sheets (24 sheet workbook). |
| **J. PENGATURAN SISTEM** | `sys-users` | Pengguna | `/sistem/pengguna` | `NOT IMPLEMENTED` | Belum ada manajemen pengguna & UI. |
| J | `sys-rbac` | Hak Akses | `/sistem/hak-akses` | `NOT IMPLEMENTED` | Belum ada matriks RBAC viewer/manager. |
| J | `sys-church` | Pengaturan Gereja | `/sistem/pengaturan-gereja` | `NOT IMPLEMENTED` | Belum ada pengaturan profil gereja, periode tutup buku, COA settings. |
| J | `sys-database` | Database | `/sistem/database` | `NOT IMPLEMENTED` | Belum ada monitor status DB & integritas skema. |
| J | `sys-backup` | Backup dan Restore | `/sistem/backup-restore` | `NOT IMPLEMENTED` | Skrip PowerShell ada, belum ada UI/API Backup Verification & SHA-256 Registry. |
| J | `sys-monitoring` | Monitoring Sistem | `/sistem/monitoring` | `NOT IMPLEMENTED` | Belum ada Security Monitoring & System Logs viewer. |

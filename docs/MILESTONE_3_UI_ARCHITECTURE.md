# MILESTONE 3 — UI ARCHITECTURE & APPLICATION SHELL
## Church Finance Intelligence Platform

---

## 1. Arsitektur Komponen App Shell

```
+-----------------------------------------------------------------------------------+
|                                 AppShell.tsx                                      |
|                                                                                   |
|  +--------------------+  +-----------------------------------------------------+  |
|  |    Sidebar.tsx     |  |                     Header.tsx                      |  |
|  |                    |  |  [Logo/Breadcrumbs] [Global Search] [Date] [User]   |  |
|  |  - Brand & Church  |  +-----------------------------------------------------+  |
|  |  - Groups A to J   |                                                           |
|  |  - Collapsible     |  +-----------------------------------------------------+  |
|  |  - Mobile Drawer   |  |               Main Content (<main>)                 |  |
|  |  - Status Badges   |  |  - KPI Cards (Pemasukan, Pengeluaran, Saldo, dll.) |  |
|  |  - RBAC Footer     |  |  - Distribusi Kelompok Dana                        |  |
|  |                    |  |  - Rekap Kas & Rekening Bank                       |  |
|  +--------------------+  +-----------------------------------------------------+  |
+-----------------------------------------------------------------------------------+
```

---

## 2. Hirarki Navigasi Resmi (Group A s.d. J)

Sesuai ketentuan, navigasi mencakup 10 kelompok utama:
- **A. DASHBOARD:** Ringkasan Keuangan (`/dashboard`, **Aktif**), Analisis Keuangan (*Belum Tersedia*), Kondisi Keuangan (*Belum Tersedia*).
- **B. TRANSAKSI:** Semua Transaksi, Pemasukan, Pengeluaran, Transfer Antar Kas, Persetujuan Transaksi, Jurnal Keuangan (*Belum Tersedia*).
- **C. KEUANGAN GEREJA:** Persembahan, Pencarian Dana, Dana Terikat, Dana Operasional, Kas dan Bank (*Belum Tersedia*).
- **D. KEUANGAN ANGGOTA:** Data Anggota, Tabungan Anggota, Iuran Pemuda, Kewajiban Anggota, Riwayat Pembayaran (*Belum Tersedia*).
- **E. KEGIATAN DAN PROGRAM:** Daftar Kegiatan, Anggaran Kegiatan, Realisasi Kegiatan, Pertanggungjawaban (*Belum Tersedia*).
- **F. PERENCANAAN KEUANGAN:** Anggaran Tahunan, Anggaran Bulanan, Alokasi Dana, Rencana Pengeluaran, Kebutuhan Keuangan (*Belum Tersedia*).
- **G. FINANCIAL INTELLIGENCE:** Pusat Simulasi, What-If Analysis, Perbandingan Skenario, Proyeksi Keuangan, Analisis Risiko, Rekomendasi AI (*Belum Tersedia*).
- **H. LAPORAN DAN AUDIT:** Laporan Pemasukan, Pengeluaran, Arus Kas, Aktivitas, Neraca Saldo, Buku Besar, Dana Terikat, Tabungan, Anggaran, Audit Trail (*Belum Tersedia*).
- **I. OTOMASI:** Bot Telegram, Notifikasi, Jadwal Laporan, Automasi Keuangan (*Belum Tersedia*).
- **J. PENGATURAN SISTEM:** Pengguna, Hak Akses, Pengaturan Gereja, Database, Backup dan Restore, Monitoring Sistem (*Belum Tersedia*).

*Seluruh modul yang dijadwalkan untuk milestone mendatang secara transparan menampilkan badge `BELUM TERSEDIA`.*

---

## 3. Matriks Responsif (Viewport Breakdown)

| Viewport | Perilaku Sidebar | Perilaku Header | Tata Letak Konten |
|:---|:---|:---|:---|
| **Mobile (< 768px)** | Drawer tersembunyi; terbuka via hamburger button. | Compact; search disembunyikan; profile icon saja. | 1 kolom / 2 kolom KPI; padding `p-4`. |
| **Tablet (768px - 1023px)** | Drawer atau collapse mode. | Search box aktif; breadcrumb ringkas. | Grid 2 kolom; padding `p-6`. |
| **Laptop / Desktop (1024px - 1439px)** | Persistent sidebar (lebar 256px); collapsible ke 64px. | Filter tanggal aktif; profile lengkap dengan role badge. | Grid 4 kolom KPI; 2 kolom distribusi dana; padding `p-8`. |
| **Large Display (>= 1440px)** | Persistent sidebar penuh. | Seluruh filter, search, notifikasi, dan profil tampil penuh. | Max-width terpusat `max-w-7xl` untuk keterbacaan optimal. |

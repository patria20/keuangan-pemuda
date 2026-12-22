# MASTER UI / UX DESIGN SPECIFICATION
## Church Finance Intelligence Platform

**Tanggal:** 06 Desember 2026

## 1. Palet Warna Enterprise Resmi
- **Deep Navy:** `#10182B` (Sidebar, Header aksen gelap, Background Dark Mode)
- **Secondary Navy:** `#172A45` (Card Dark Mode, tombol sekunder)
- **White:** `#FFFFFF` (Permukaan Card Light Mode)
- **Soft Background:** `#F4F7FA` (Canvas utama Light Mode)
- **Mint:** `#19B99A` (Positif, sehat, tercapai, pemasukan)
- **Amber:** `#F2B544` (Perhatian, dana terikat, antrean otorisasi)
- **Rose:** `#F15B78` (Risiko, pengeluaran, penolakan, peringatan kritis)
- **Slate:** `#8290A8` (Teks sekunder/muted, label sumbu grafik)
- **Border:** `#E3E9F0` (Garis pembatas card & tabel Light Mode)

## 2. Tipografi & Tema
- Font utama: `Inter` dengan `font-variant-numeric: tabular-nums` wajib pada seluruh angka keuangan.
- Mendukung **Light Mode** (`:root`) dan **Dark Mode** (`.dark`) secara konsisten melalui CSS Variables di `src/app/globals.css` dan **Theme Switcher** di `Header.tsx`.
- Mendukung `@media print` untuk pencetakan & ekspor PDF laporan resmi tanpa sidebar/header.

## 3. Struktur Visualisasi ("The Frame" & "Prove the Number")
Setiap halaman analitik mengikuti kerangka standar `PageFrame`:
1. Header halaman + deskripsi + Action Bar.
2. Filter Global (Hari Ini, 7 Hari, Bulan Ini, Bulan Lalu, Tahun Ini, Custom Date Range, Pos Dana, Kas/Bank).
3. Hero Metric (`Total Saldo Kas & Bank`) + 5 Supporting KPI Scorecards (perbandingan, delta %, arah, status, sparkline, tooltip).
4. Visualisasi Utama & Pendukung (Area Chart tren, Donut komposisi pemasukan, Horizontal Bar kategori belanja, Bullet progress anggaran).
5. Panel Financial Intelligence & Tabel Rincian untuk penelusuran ke transaksi sumber.
6. Footer Provenance Data (`Asia/Jakarta WIB`).

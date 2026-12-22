# MILESTONE 3 — ENTERPRISE DESIGN SYSTEM
## Church Finance Intelligence Platform

**Versi:** `3.0.0`  
**Karakter Visual:** Enterprise, Institutional Treasury, Minimalis, Bersih, Elegan, Bebas Emoji, Angka Tabular.

---

## 1. Filosofi & Karakter Visual

Sistem antarmuka CHURCH FINANCE INTELLIGENCE PLATFORM dirancang menyerupai terminal analitik institusional perbankan dan perbendaharaan modern.

### Prinsip Desain:
1. **Kejelasan Finansial Di Atas Dekorasi:** Mengutamakan visibilitas data keuangan, status dana, dan margin risiko daripada efek animasi atau gradien mencolok.
2. **Keterbacaan Angka (Tabular Figures):** Seluruh nilai mata uang, persentase, dan tanggal menggunakan kelas font `.tabular-nums` (`font-variant-numeric: tabular-nums`) agar angka tetap rata secara vertikal saat dibandingkan dalam tabel atau kartu ringkasan.
3. **Standar Simbologi Bersih:** Menggunakan **Lucide Icons** dengan ukuran seragam (14px–20px); dilarang keras menggunakan emoji grafis sebagai ikon antarmuka.
4. **Bahasa Indonesia Baku:** Seluruh istilah antarmuka menggunakan nomenklatur resmi perbankan dan keuangan Indonesia (misalnya: *Ringkasan Keuangan*, *Pemasukan*, *Pengeluaran*, *Surplus/Defisit*, *Dana Terikat*, *Liabilitas Kustodian*).

---

## 2. Palet Warna Resmi (Enterprise Deep Navy)

| Peran Warna | Nama Token | Nilai Hex | Penggunaan Utama |
|:---|:---|:---:|:---|
| **Primary Background** | `navy-900` | `#061527` | Latar belakang dasar aplikasi. |
| **Deepest Background** | `navy-950` | `#040d1a` | Latar header, footer sidebar, backdrop. |
| **Secondary Surface** | `navy-850` | `#091f38` | Latar list item, card subtil, panel sekunder. |
| **Card Surface** | `navy-800` | `#0b2545` | Kartu KPI, kontainer informasi utama. |
| **Card Elevated** | `navy-750` | `#112a4a` | Kartu dengan penekanan analitik khusus (Distribusi Dana). |
| **Border & Divider** | `navy-600` | `#1e3a63` | Garis batas antar komponen dan tabel. |
| **Text Primary** | `slate-50` | `#f8fafc` | Judul, nominal angka, label aktif. |
| **Text Secondary** | `slate-400` | `#94a3b8` | Deskripsi, keterangan akun, metadata. |
| **Income (Pemasukan)** | `financial-income` | `#10b981` | Indikator pemasukan, surplus, tren positif. |
| **Expense (Pengeluaran)** | `financial-expense`| `#f43f5e` | Indikator pengeluaran, defisit, beban. |
| **Warning (Peringatan)** | `financial-warning`| `#f59e0b` | Peringatan ambang batas anggaran, dana terikat. |
| **Information (Info)** | `financial-info` | `#3b82f6` | Badge peran, tombol aksi primer, status aktif. |

---

## 3. Konvensi Pemformatan Indonesia

- **Mata Uang:** `Rp 125.000.000` (spasi standar pemisah, tanpa desimal jika bulat).
- **Tanggal:** `01 Desember 2026` (dua digit hari, nama bulan lengkap, empat digit tahun).
- **Persentase:** `12,5%` (pemisah desimal koma).
- **Bilangan Bulat:** `1.500.000` (pemisah ribuan titik).

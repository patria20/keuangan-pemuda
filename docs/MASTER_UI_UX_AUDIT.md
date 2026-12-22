# MASTER UI / UX AUDIT
## Church Finance Intelligence Platform

**Tanggal Audit:** 06 Desember 2026  
**Referensi Wajib:**
1. Standar Enterprise Section 4 (`PanduanVisualisasiDashboard_v2` — *Data First*, *The Frame*, *KPI Scorecard*, *Visualization Dictionary*, *Dashboard Assembly*, *Prove the Number*, *Advanced Analytics*).
2. Standar Design System Section 5 (Palet `#10182B`, `#172A45`, `#FFFFFF`, `#F4F7FA`, `#19B99A`, `#F2B544`, `#F15B78`, `#8290A8`, `#E3E9F0`, Inter, Light Mode & Dark Mode konsisten).
3. Referensi Visual Enterprise Dashboard (hirarki KPI card bersih, ring gauge / donut proporsional, area chart dengan threshold, tabel analitik berpaginasi).

---

## 1. Temuan Masalah UI/UX Saat Ini

| Area | Kondisi Aktual | Kesenjangan terhadap Standar Enterprise |
|---|---|---|
| **Palet Warna & Token CSS** | Menggunakan Deep Navy lama (`#061527`, `#0b2545`, `#1e3a63`) hardcoded di berbagai komponen. | Tidak selaras dengan token standar (`#10182B`, `#172A45`, `#FFFFFF`, `#F4F7FA`, `#19B99A`, `#F2B544`, `#F15B78`, `#8290A8`, `#E3E9F0`). |
| **Dual Theme (Light & Dark Mode)** | `RootLayout` memakai `bg-slate-50 text-slate-900`, `AppShell` memaksa `bg-[#061527] text-slate-100`, sedangkan form `/transaksi/pemasukan` memakai campuran `bg-white dark:bg-navy-800`. | Terjadi bentrok visual antar halaman; belum ada **Theme Switcher** (Light Mode crisp putih `#F4F7FA`/`#FFFFFF` + Dark Mode `#10182B`/`#172A45`) yang konsisten via CSS variables. |
| **AppShell Coverage** | Hanya `/dashboard` yang memiliki `layout.tsx` dengan `<AppShell>`. | `/transaksi/*` tampil tanpa Sidebar dan Header global (tidak punya "The Frame"). |
| **Header Global** | Search input belum terhubung aksi pencarian; tombol lonceng notifikasi statis; belum ada Theme Switcher, Role Switcher / Profil interaktif, dan Quick Action bar. | Header harus mendukung Global Search fungsional, Notification Center dropdown, Theme Switcher, serta status role & pengguna aktif. |
| **Sidebar Navigasi** | Menampilkan grup A–J tetapi 48 dari 49 menu bertuliskan `BELUM TERSEDIA` dan `cursor-not-allowed`, serta desktop `w-inherit` pada fixed container kadang tidak sinkron saat collapse. | Seluruh menu yang diimplementasikan harus aktif (`isAvailable: true`), memiliki collapse/expand yang akurat, badge notifikasi antrean approval, dan mobile drawer mulus. |
| **KPI Scorecard** | Saat ini baru 4 KPI card di dashboard tanpa sparkline, target comparison, maupun status terstruktur; semua kartu berbobot visual sama. | Membutuhkan 6 KPI utama (Total Pemasukan, Total Pengeluaran, Saldo Kas & Bank [Hero], Surplus/Defisit, Dana Terikat, Realisasi Anggaran) dengan perbandingan MoM, sparkline ringkas, status, target, dan tooltip "Prove the Number". |
| **Filter Global** | Belum ada Custom Date Range picker pada UI `DashboardFilter.tsx`, dan belum terintegrasi dengan data terpusat. | Perlu support Hari Ini, 7 Hari, Bulan Ini, Bulan Sebelumnya, Tahun Ini, Custom Date Range, Pos Dana, dan Rekening Kas/Bank. |
| **Komponen UI Reusable** | Sudah ada `Card`, `Badge`, `Button`, `Modal`, `EmptyState`. | Perlu tambahan: `Toast` notification system, `Skeleton`, `DataTable` standar dengan sorting/search/pagination, `KPIScorecard`, `AuditTimeline`, `FilterBar`, `ExportButton`. |

---

## 2. Rencana Standarisasi Visual ("The Frame" & Design Tokens)

1. **CSS Variables (`globals.css`)**:
   - Mendefinisikan semantic tokens `--bg-app`, `--bg-surface`, `--bg-elevated`, `--bg-sidebar`, `--border-default`, `--text-primary`, `--text-secondary`, `--text-muted`, `--accent-mint`, `--accent-amber`, `--accent-rose`, `--accent-navy` untuk `:root` (Light Mode — Clean Enterprise Soft Background `#F4F7FA` + `#FFFFFF` cards + `#10182B` sidebar/navy accents) dan `.dark` (Dark Cockpit — Deep Navy `#10182B` + Secondary Navy `#172A45`).
2. **Tipografi**:
   - Memuat font **Inter** melalui `next/font/google` dengan `tabular-nums` wajib pada seluruh nominal Rupiah, persentase, dan kode akun.
3. **Hierarki Dashboard**:
   - **Band 1**: Global Filter & Quick Actions Bar.
   - **Band 2**: Hero Metric (Saldo Kas & Bank + Net Position) + 5 Supporting KPI Scorecards.
   - **Band 3**: Main Visualizations (Tren Pemasukan vs Pengeluaran + Realisasi vs Target Anggaran).
   - **Band 4**: Composition & Liquidity (Komposisi Sumber Pemasukan, Distribusi Pengeluaran, Posisi Pos Dana & Rekening).
   - **Band 5**: Financial Intelligence & Early Warning + Tabel Transaksi Terbaru (searchable, sortable, click-to-inspect).
   - **Band 6**: Footer Data Provenance ("Sumber Data & Jejak Audit Perhitungan").

# UI/UX AUDIT — PEMUDA GMIM FINANCE (v3.0)

**Tanggal Audit:** 22 Desember 2026

## 1. Inkonsistensi Design Tokens (Purple GMIM vs Legacy Navy/Emerald)

Master Prompt v3.0 mewajibkan identitas visual **Premium Purple Institutional Financial Platform** (`#43236B`, `#68449A`, `#302047`, `#D8C8EC`, `#F0EBF6`, `#F7F5FA`, `#FFFFFF`, `#241B2D`, `#746B7D`, `#E9E3EF`).

Fakta aktual di kode sumber:
- `src/app/globals.css`: Light mode sudah menggunakan palet Purple (`#43236B`), **tetapi** blok `.dark` (baris 58-97) masih menggunakan palet Navy (`#0d1a2b`, `#12243a`, `#162c46`) & Emerald (`#16866a`).
- `tailwind.config.ts`: Masih mendefinisikan `youth.navy: #12243A`, `enterprise.navy: #12243A`, `navy: {...}`, `youth.emerald: #16866A` tanpa token `purple`/`gmim` terpusat.
- File lain yang masih memuat warna Navy `#12243A` / `#1A3250` / `bg-navy` / `text-navy`:
  - `src/components/dashboard/DashboardContainer.tsx` (2 match)
  - `src/components/ui/Badge.tsx` (1 match)
  - `src/components/ui/Drawer.tsx` (1 match)
  - `src/modules/reports/weekly-report-service.ts` (1 match)
  - `src/app/login/page.tsx` (1 match — seluruh panel brand masih Navy & Emerald + teks "CHURCH FINANCE")
  - `src/components/dashboard/TrendChart.tsx` (1 match)
  - `src/components/layout/Sidebar.tsx` (1 match — backdrop mobile `bg-[#12243A]/60`)
  - `src/components/layout/Header.tsx` (avatar `bg-[#172A45]` dan aksen `#16866A` / `#19B99A`)

## 2. Identitas Logo Resmi

- File tersedia di `public/images/`:
  - `logo-gmim.jpg`
  - `logo-pemuda-gmim.png`
- Di `src/components/layout/Sidebar.tsx:55-60`, **hanya `logo-pemuda-gmim.png`** yang dirender. `logo-gmim.jpg` belum digabungkan secara elegan dan proporsional.
- Di `src/app/login/page.tsx:66-68`, masih menggunakan ikon Lucide `Church`, bukan kedua logo resmi GMIM & Pemuda GMIM.

## 3. Bug Ikon & Navigasi Sidebar (`src/components/layout/Sidebar.tsx` & `src/config/navigation.ts`)

- `ITEM_ICON_MAP` di `Sidebar.tsx:31-43` masih menggunakan ID lama (`y-income`, `y-expense`, `y-transfer`, `y-history`, `y-budgets`, `y-simulation`), sementara `YOUTH_NAVIGATION` di `navigation.ts` menggunakan ID baru (`y-tx`, `y-cashbank`, `y-dues`, `y-offerings`, `y-fundraising`, `y-receivables`, `y-debt`, `y-members`, `y-activity-budget`, `y-planning`, `y-telegram`, `y-sheets`). Akibatnya sebagian besar item sidebar jatuh ke ikon default `LayoutDashboard`.
- `navigation.ts` memiliki **duplicate href**: `y-fundraising` dan `y-receivables` keduanya menuju `/keuangan/pencarian-dana`.
- Halaman `/keuangan/utang-internal` tersedia, tetapi belum ada entri menu khusus (untuk OWNER) di `YOUTH_NAVIGATION`.
- Footer Sidebar menampilkan teks *"Pembukuan Ganda / Audit & Saldo Terverifikasi"* dengan titik hijau statis tanpa memeriksa status koneksi database nyata.

## 4. Timezone & Label

- `src/components/layout/Header.tsx:21,62` menampilkan tanggal menggunakan `formatTanggalWIB` (`Asia/Jakarta`), bukan **`Asia/Makassar` (WITA)**.
- `src/app/login/page.tsx` dan `src/components/layout/Header.tsx` masih menggunakan istilah "Bendahara Jemaat" / "TREASURER" / "Church Finance" dan 8 preset role.

## 5. Komponen Design System yang Diminta Master Prompt

Sudah ada: `Sidebar`, `Header`, `DataTable`, `Badge`, `Button`, `Card`, `Drawer`, `EmptyState`, `KPIScorecard`, `Modal`, `PageFrame`.  
Belum ada sebagai komponen reusable terpisah: `Breadcrumb`, `PageHeader`, `SearchBar`, `FilterPanel`, `CurrencyDisplay`, `DateDisplay`, `ChartContainer`, `ConfirmationDialog`, `FormDialog`, `NotificationPanel`, `ActivityTimeline`, `LoadingSkeleton`, `ErrorState`, `PermissionDenied`, `ExportMenu`, `TelegramDraftCard`, `AIAnalysisCard`.


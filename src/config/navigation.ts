import {
  LayoutDashboard,
  ArrowLeftRight,
  Landmark,
  Users,
  CalendarCheck,
  PiggyBank,
  BrainCircuit,
  FileSpreadsheet,
  Bot,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  id: string;
  title: string;
  href: string;
  isAvailable: boolean;
  description?: string;
}

export interface NavGroup {
  id: string;
  title: string;
  icon: LucideIcon;
  items: NavItem[];
}

export const ENTERPRISE_NAVIGATION: NavGroup[] = [
  {
    id: "dashboard",
    title: "A. DASHBOARD",
    icon: LayoutDashboard,
    items: [
      { id: "overview", title: "Ringkasan Keuangan", href: "/dashboard", isAvailable: true },
      { id: "analysis", title: "Analisis Keuangan", href: "/dashboard/analisis", isAvailable: true },
      { id: "health", title: "Kondisi Keuangan", href: "/dashboard/kondisi", isAvailable: true },
    ],
  },
  {
    id: "transactions",
    title: "B. TRANSAKSI",
    icon: ArrowLeftRight,
    items: [
      { id: "tx-all", title: "Semua Transaksi", href: "/transaksi", isAvailable: true },
      { id: "tx-income", title: "Pemasukan", href: "/transaksi/pemasukan", isAvailable: true },
      { id: "tx-expense", title: "Pengeluaran", href: "/transaksi/pengeluaran", isAvailable: true },
      { id: "tx-transfer", title: "Transfer Antar Kas", href: "/transaksi/transfer", isAvailable: true },
      { id: "tx-approval", title: "Persetujuan Transaksi", href: "/transaksi/persetujuan", isAvailable: true },
      { id: "tx-journal", title: "Jurnal Keuangan", href: "/transaksi/jurnal", isAvailable: true },
    ],
  },
  {
    id: "church-finance",
    title: "C. KEUANGAN GEREJA",
    icon: Landmark,
    items: [
      { id: "offerings", title: "Persembahan", href: "/keuangan/persembahan", isAvailable: true },
      { id: "fundraising", title: "Pencarian Dana", href: "/keuangan/pencarian-dana", isAvailable: true },
      { id: "restricted-funds", title: "Dana Terikat", href: "/keuangan/dana-terikat", isAvailable: true },
      { id: "operational-funds", title: "Dana Operasional", href: "/keuangan/dana-operasional", isAvailable: true },
      { id: "cash-bank", title: "Kas dan Bank", href: "/keuangan/kas-bank", isAvailable: true },
    ],
  },
  {
    id: "members",
    title: "D. KEUANGAN ANGGOTA",
    icon: Users,
    items: [
      { id: "member-data", title: "Data Anggota", href: "/anggota", isAvailable: true },
      { id: "member-savings", title: "Tabungan Anggota", href: "/anggota/tabungan", isAvailable: true },
      { id: "member-dues", title: "Iuran Pemuda", href: "/anggota/iuran-pemuda", isAvailable: true },
      { id: "member-obligations", title: "Kewajiban Anggota", href: "/anggota/kewajiban", isAvailable: true },
      { id: "member-history", title: "Riwayat Pembayaran", href: "/anggota/riwayat-pembayaran", isAvailable: true },
    ],
  },
  {
    id: "programs",
    title: "E. KEGIATAN DAN PROGRAM",
    icon: CalendarCheck,
    items: [
      { id: "act-list", title: "Daftar Kegiatan", href: "/kegiatan", isAvailable: true },
      { id: "act-budgets", title: "Anggaran Kegiatan", href: "/kegiatan/anggaran", isAvailable: true },
      { id: "act-realization", title: "Realisasi Kegiatan", href: "/kegiatan/realisasi", isAvailable: true },
      { id: "act-lpj", title: "Pertanggungjawaban", href: "/kegiatan/lpj", isAvailable: true },
    ],
  },
  {
    id: "planning",
    title: "F. PERENCANAAN KEUANGAN",
    icon: PiggyBank,
    items: [
      { id: "plan-annual", title: "Anggaran Tahunan", href: "/perencanaan/anggaran-tahunan", isAvailable: true },
      { id: "plan-monthly", title: "Anggaran Bulanan", href: "/perencanaan/anggaran-bulanan", isAvailable: true },
      { id: "plan-allocation", title: "Alokasi Dana", href: "/perencanaan/alokasi-dana", isAvailable: true },
      { id: "plan-expense", title: "Rencana Pengeluaran", href: "/perencanaan/rencana-pengeluaran", isAvailable: true },
      { id: "plan-needs", title: "Kebutuhan Keuangan", href: "/perencanaan/kebutuhan-keuangan", isAvailable: true },
    ],
  },
  {
    id: "intelligence",
    title: "G. FINANCIAL INTELLIGENCE",
    icon: BrainCircuit,
    items: [
      { id: "intel-sim", title: "Pusat Simulasi", href: "/intelligence/simulasi", isAvailable: true },
      { id: "intel-whatif", title: "What-If Analysis", href: "/intelligence/what-if", isAvailable: true },
      { id: "intel-scenarios", title: "Perbandingan Skenario", href: "/intelligence/skenario", isAvailable: true },
      { id: "intel-forecast", title: "Proyeksi Keuangan", href: "/intelligence/proyeksi", isAvailable: true },
      { id: "intel-risk", title: "Analisis Risiko", href: "/intelligence/risiko", isAvailable: true },
      { id: "intel-ai", title: "Rekomendasi AI", href: "/intelligence/rekomendasi-ai", isAvailable: true },
    ],
  },
  {
    id: "reporting",
    title: "H. LAPORAN DAN AUDIT",
    icon: FileSpreadsheet,
    items: [
      { id: "rep-income", title: "Laporan Pemasukan", href: "/laporan/pemasukan", isAvailable: true },
      { id: "rep-expense", title: "Laporan Pengeluaran", href: "/laporan/pengeluaran", isAvailable: true },
      { id: "rep-cashflow", title: "Laporan Arus Kas", href: "/laporan/arus-kas", isAvailable: true },
      { id: "rep-activity", title: "Laporan Aktivitas", href: "/laporan/aktivitas", isAvailable: true },
      { id: "rep-trialbalance", title: "Neraca Saldo", href: "/laporan/neraca-saldo", isAvailable: true },
      { id: "rep-ledger", title: "Buku Besar", href: "/laporan/buku-besar", isAvailable: true },
      { id: "rep-restricted", title: "Laporan Dana Terikat", href: "/laporan/dana-terikat", isAvailable: true },
      { id: "rep-savings", title: "Laporan Tabungan Anggota", href: "/laporan/tabungan-anggota", isAvailable: true },
      { id: "rep-budget", title: "Laporan Anggaran", href: "/laporan/anggaran", isAvailable: true },
      { id: "rep-audit", title: "Audit Trail", href: "/laporan/audit-trail", isAvailable: true },
    ],
  },
  {
    id: "automation",
    title: "I. OTOMASI",
    icon: Bot,
    items: [
      { id: "auto-telegram", title: "Bot Telegram", href: "/otomasi/telegram", isAvailable: true },
      { id: "auto-notifications", title: "Notifikasi", href: "/otomasi/notifikasi", isAvailable: true },
      { id: "auto-schedule", title: "Jadwal Laporan", href: "/otomasi/jadwal", isAvailable: true },
      { id: "auto-rules", title: "Automasi Keuangan", href: "/otomasi/aturan", isAvailable: true },
    ],
  },
  {
    id: "system",
    title: "J. PENGATURAN SISTEM",
    icon: Settings,
    items: [
      { id: "sys-users", title: "Pengguna", href: "/sistem/pengguna", isAvailable: true },
      { id: "sys-rbac", title: "Hak Akses", href: "/sistem/hak-akses", isAvailable: true },
      { id: "sys-church", title: "Pengaturan Gereja", href: "/sistem/pengaturan-gereja", isAvailable: true },
      { id: "sys-database", title: "Database", href: "/sistem/database", isAvailable: true },
      { id: "sys-backup", title: "Backup dan Restore", href: "/sistem/backup-restore", isAvailable: true },
      { id: "sys-monitoring", title: "Monitoring Sistem", href: "/sistem/monitoring", isAvailable: true },
    ],
  },
];

// Backward-compatible alias
export const NAVIGATION_GROUPS = ENTERPRISE_NAVIGATION;

/**
 * Navigasi Utama — Pemuda GMIM Finance (Single-Owner Architecture)
 * Kelompok: OVERVIEW, KEUANGAN, PENCARIAN DANA, KEWAJIBAN, PERENCANAAN, LAPORAN, SISTEM
 * Tanpa duplicate href; setiap menu mengarah ke halaman aktif.
 */
export const YOUTH_NAVIGATION: NavGroup[] = [
  {
    id: "gmim-overview",
    title: "OVERVIEW",
    icon: LayoutDashboard,
    items: [
      { id: "y-dashboard", title: "Dashboard", href: "/dashboard", isAvailable: true },
    ],
  },
  {
    id: "gmim-keuangan",
    title: "KEUANGAN",
    icon: Landmark,
    items: [
      { id: "y-tx", title: "Transaksi", href: "/transaksi", isAvailable: true },
      { id: "y-cashbank", title: "Kas, Bank & E-Wallet", href: "/keuangan/kas-bank", isAvailable: true },
      { id: "y-savings", title: "Tabungan Anggota", href: "/anggota/tabungan", isAvailable: true },
      { id: "y-dues", title: "Iuran Anggota", href: "/anggota/iuran-pemuda", isAvailable: true },
      { id: "y-offerings", title: "Persembahan Ibadah", href: "/keuangan/persembahan", isAvailable: true },
    ],
  },
  {
    id: "gmim-fundraising",
    title: "PENCARIAN DANA",
    icon: PiggyBank,
    items: [
      { id: "y-fundraising", title: "Kegiatan & Piutang", href: "/keuangan/pencarian-dana", isAvailable: true },
      { id: "y-approvals", title: "Konfirmasi Transaksi", href: "/transaksi/persetujuan", isAvailable: true },
    ],
  },
  {
    id: "gmim-kewajiban",
    title: "KEWAJIBAN",
    icon: ArrowLeftRight,
    items: [
      { id: "y-debt", title: "Utang Organisasi", href: "/keuangan/utang", isAvailable: true },
      { id: "y-internal-debt", title: "Utang Internal (Rahasia)", href: "/keuangan/utang-internal", isAvailable: true },
    ],
  },
  {
    id: "gmim-perencanaan",
    title: "PERENCANAAN",
    icon: CalendarCheck,
    items: [
      { id: "y-planning", title: "Anggaran Bulanan", href: "/perencanaan/anggaran-bulanan", isAvailable: true },
      { id: "y-activity-budget", title: "Anggaran Kegiatan", href: "/kegiatan/anggaran", isAvailable: true },
      { id: "y-simulation", title: "Simulasi Keuangan", href: "/intelligence/simulasi", isAvailable: true },
    ],
  },
  {
    id: "gmim-laporan",
    title: "LAPORAN",
    icon: FileSpreadsheet,
    items: [
      { id: "y-reports", title: "Laporan Keuangan", href: "/laporan/aktivitas", isAvailable: true },
      { id: "y-report-savings", title: "Laporan Tabungan", href: "/laporan/tabungan-anggota", isAvailable: true },
      { id: "y-report-budget", title: "Laporan Anggaran", href: "/laporan/anggaran", isAvailable: true },
      { id: "y-change-history", title: "Riwayat Perubahan", href: "/transaksi/riwayat-perubahan", isAvailable: true },
    ],
  },
  {
    id: "gmim-sistem",
    title: "SISTEM",
    icon: Settings,
    items: [
      { id: "y-members", title: "Anggota", href: "/anggota", isAvailable: true },
      { id: "y-staff", title: "Manajemen Petugas", href: "/sistem/petugas", isAvailable: true },
      { id: "y-telegram", title: "Telegram AI", href: "/otomasi/telegram", isAvailable: true },
      { id: "y-sheets", title: "Google Sheets", href: "/otomasi/jadwal", isAvailable: true },
      { id: "y-backup", title: "Backup & Arsip", href: "/sistem/backup-restore", isAvailable: true },
      { id: "y-health", title: "Kesehatan Sistem", href: "/sistem/kesehatan", isAvailable: true },
      { id: "y-settings", title: "Pengaturan", href: "/sistem/pengaturan-gereja", isAvailable: true },
    ],
  },
];

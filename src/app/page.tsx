import Link from "next/link";
import { LandingHeader } from "@/components/landing/LandingClient";
import {
  ArrowRight,
  ArrowLeftRight,
  HandCoins,
  Store,
  Users,
  PieChart,
  FileSpreadsheet,
  Bot,
  ShieldCheck,
  Lock,
  History,
  Database,
  CheckCircle2,
  UserCheck,
  TrendingUp,
  TrendingDown,
  Wallet,
} from "lucide-react";

const FEATURES = [
  {
    icon: ArrowLeftRight,
    title: "Pusat Transaksi",
    desc: "Pemasukan, pengeluaran, transfer antar-akun netral, persetujuan OWNER, serta koreksi via reversal tanpa menghapus jejak.",
  },
  {
    icon: HandCoins,
    title: "Persembahan Ibadah",
    desc: "Dicatat terpisah dari kas operasional Pemuda GMIM lengkap dengan status penyerahan dan pengingat mingguan WITA.",
  },
  {
    icon: Store,
    title: "Pencarian Dana & Piutang",
    desc: "Mendukung banyak kegiatan dan item penjualan sekaligus, cicilan bertahap, serta pemisahan piutang dari kas diterima.",
  },
  {
    icon: Users,
    title: "Tabungan & Iuran Anggota",
    desc: "Saldo tabungan dipisahkan sebagai liabilitas anggota dan rekap iuran tercatat rapi beserta Portal Anggota privat.",
  },
  {
    icon: PieChart,
    title: "Anggaran & Perencanaan",
    desc: "Susun pagu kegiatan, pantau realisasi, dan lakukan simulasi keuangan tanpa mengubah saldo aktual.",
  },
  {
    icon: FileSpreadsheet,
    title: "Laporan Keuangan Resmi",
    desc: "Kop surat resmi GMIM & Pemuda GMIM (kiri logo GMIM, kanan logo Pemuda), siap cetak PDF, dan format Rupiah (IDR).",
  },
];

const STEPS = [
  { num: "01", title: "Masuk sebagai OWNER / Petugas", desc: "Akses sesuai peran dan penugasan resmi." },
  { num: "02", title: "Catat Transaksi / Kirim Struk", desc: "Input lewat web atau draft Telegram AI." },
  { num: "03", title: "Validasi & Konfirmasi", desc: "Hanya OWNER yang mengesahkan transaksi resmi." },
  { num: "04", title: "Laporan & Transparansi", desc: "Saldo, laporan resmi, dan portal anggota terbarui." },
];

const SECURITY_ITEMS = [
  { icon: Lock, title: "Single-Owner Control", desc: "Hanya OWNER yang memiliki kendali penuh sistem dan data rahasia." },
  { icon: ShieldCheck, title: "Otorisasi Petugas Granular", desc: "Petugas hanya melihat kegiatan atau anggota yang ditugaskan." },
  { icon: History, title: "Audit Trail Immutable", desc: "Setiap perubahan transaksi tercatat aktor, waktu, dan alasannya." },
  { icon: Bot, title: "Telegram ANYONE_DRAFT", desc: "Pengirim umum hanya membuat draft; AI tidak mengesahkan transaksi." },
  { icon: Database, title: "Supabase PostgreSQL & RLS", desc: "Skema Decimal(19, 2) dengan Row Level Security untuk data privat." },
  { icon: UserCheck, title: "Portal Anggota Privat", desc: "Akses token privat revocable tanpa melihat data anggota lain." },
];

const DEMO_BARS = [
  { month: "Jul", inc: 62, exp: 40 },
  { month: "Agu", inc: 74, exp: 48 },
  { month: "Sep", inc: 58, exp: 44 },
  { month: "Okt", inc: 82, exp: 50 },
  { month: "Nov", inc: 76, exp: 46 },
  { month: "Des", inc: 92, exp: 54 },
];

export default function HomePage() {
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[#F7F5FA] text-[#241B2D] flex flex-col overflow-x-hidden">
      <LandingHeader />

      {/* HERO SECTION */}
      <section id="beranda" className="relative bg-white border-b border-[#E9E3EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F0EBF6] border border-[#D8C8EC] text-[#43236B] text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-[#43236B]" />
                Komisi Pelayanan Pemuda GMIM • WITA (IDR)
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-[#241B2D] leading-[1.15] tracking-tight">
                Kelola Keuangan Pemuda GMIM dengan Lebih{" "}
                <span className="text-[#43236B]">Cerdas, Transparan, dan Terencana.</span>
              </h1>

              <p className="text-sm sm:text-base text-[#746B7D] leading-relaxed max-w-xl">
                Platform pengelolaan keuangan terpadu untuk mencatat transaksi, mengelola persembahan terpisah, memantau pencarian dana &amp; piutang, tabungan anggota, serta otomasi draft Telegram AI.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl text-sm font-semibold text-white bg-[#43236B] hover:bg-[#302047] transition shadow-sm active:scale-[0.99]"
                >
                  Masuk ke Sistem
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#fitur"
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl text-sm font-semibold text-[#43236B] bg-[#F0EBF6] hover:bg-[#D8C8EC]/60 border border-[#D8C8EC] transition"
                >
                  Jelajahi Fitur
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-[#746B7D]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16845B]" /> Single-Owner + Petugas
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16845B]" /> Portal Anggota Privat
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16845B]" /> Mobile-First
                </span>
              </div>
            </div>

            {/* Right Preview Card — Clearly Labeled DATA SIMULASI */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[#E9E3EF] bg-[#F7F5FA] p-4 sm:p-5 shadow-[0_12px_32px_rgba(67,35,107,0.08)] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#241B2D]">Pratinjau Dashboard Keuangan</p>
                    <p className="text-[11px] text-[#746B7D]">Tampilan contoh untuk ilustrasi sistem</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-[#D99A28]/15 text-[#9a6b14] border border-[#D99A28]/35">
                    Data Simulasi
                  </span>
                </div>

                {/* 2-Column Mobile-Friendly KPIs */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white rounded-xl border border-[#E9E3EF] p-3.5">
                    <p className="text-[11px] text-[#746B7D] flex items-center gap-1">
                      <Wallet className="w-3.5 h-3.5 text-[#43236B]" /> Saldo Kas (Demo)
                    </p>
                    <p className="text-base sm:text-lg font-bold text-[#241B2D] tabular-nums mt-1">
                      Rp 4.250.000
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E9E3EF] p-3.5">
                    <p className="text-[11px] text-[#746B7D] flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5 text-[#16845B]" /> Pemasukan (Demo)
                    </p>
                    <p className="text-base sm:text-lg font-bold text-[#16845B] tabular-nums mt-1">
                      Rp 2.800.000
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E9E3EF] p-3.5">
                    <p className="text-[11px] text-[#746B7D] flex items-center gap-1">
                      <TrendingDown className="w-3.5 h-3.5 text-[#C74747]" /> Pengeluaran (Demo)
                    </p>
                    <p className="text-base sm:text-lg font-bold text-[#C74747] tabular-nums mt-1">
                      Rp 1.350.000
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-[#E9E3EF] p-3.5">
                    <p className="text-[11px] text-[#746B7D]">Dana Terikat (Demo)</p>
                    <p className="text-base sm:text-lg font-bold text-[#43236B] tabular-nums mt-1">
                      Rp 1.500.000
                    </p>
                  </div>
                </div>

                {/* Lightweight CSS Bar Chart Preview */}
                <div className="bg-white rounded-xl border border-[#E9E3EF] p-4 space-y-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#241B2D]">Tren Pemasukan vs Pengeluaran</span>
                    <div className="flex items-center gap-3 text-[#746B7D]">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-sm bg-[#43236B]" /> Masuk
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-sm bg-[#D8C8EC]" /> Keluar
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-6 gap-2 items-end h-28 pt-2">
                    {DEMO_BARS.map((b) => (
                      <div key={b.month} className="flex flex-col items-center gap-1.5 h-full justify-end">
                        <div className="flex items-end gap-1 h-20 w-full justify-center">
                          <div
                            className="w-2.5 sm:w-3 rounded-t bg-[#43236B]"
                            style={{ height: `${b.inc}%` }}
                          />
                          <div
                            className="w-2.5 sm:w-3 rounded-t bg-[#D8C8EC]"
                            style={{ height: `${b.exp}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-[#746B7D] font-medium">{b.month}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURE SHOWCASE */}
      <section id="fitur" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="max-w-2xl mb-10 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#68449A]">
            Fitur Unggulan
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#241B2D] tracking-tight">
            Semua Administrasi Keuangan Pemuda dalam Satu Sistem
          </h2>
          <p className="text-sm text-[#746B7D]">
            Dirancang sederhana untuk penggunaan sehari-hari di HP maupun laptop, namun tetap kuat secara akuntansi.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white rounded-2xl border border-[#E9E3EF] p-5 space-y-3 hover:border-[#D8C8EC] transition shadow-[0_1px_3px_rgba(67,35,107,0.04)]"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F0EBF6] text-[#43236B] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#241B2D]">{f.title}</h3>
                <p className="text-sm text-[#746B7D] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="cara-kerja" className="bg-white border-y border-[#E9E3EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-2xl mb-10 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#68449A]">
              Alur Kerja
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#241B2D] tracking-tight">
              Empat Langkah Mudah Mengelola Keuangan
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {STEPS.map((s) => (
              <div key={s.num} className="rounded-2xl bg-[#F7F5FA] border border-[#E9E3EF] p-5 space-y-2">
                <span className="text-xs font-mono font-bold text-[#43236B] bg-[#F0EBF6] border border-[#D8C8EC] px-2.5 py-1 rounded-lg inline-block">
                  {s.num}
                </span>
                <h3 className="text-sm font-bold text-[#241B2D] pt-1">{s.title}</h3>
                <p className="text-xs text-[#746B7D] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECURITY & TRUST */}
      <section id="keamanan" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="max-w-2xl mb-10 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#68449A]">
            Keamanan &amp; Tata Kelola
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#241B2D] tracking-tight">
            Dirancang untuk Transparansi tanpa Mengorbankan Privasi
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {SECURITY_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5 bg-white rounded-2xl border border-[#E9E3EF] p-5">
                <div className="w-9 h-9 rounded-xl bg-[#F0EBF6] text-[#43236B] flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#241B2D]">{item.title}</h3>
                  <p className="text-xs text-[#746B7D] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full">
        <div className="rounded-3xl bg-[#43236B] text-white p-8 sm:p-12 text-center space-y-5 shadow-[0_16px_40px_rgba(67,35,107,0.2)]">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Mulai Kelola Keuangan dengan Lebih Terencana.
          </h2>
          <p className="text-sm text-[#E9E3EF] max-w-xl mx-auto leading-relaxed">
            Seluruh pencatatan, pengawasan, analisis, dan laporan keuangan Pemuda GMIM dalam satu sistem terpadu.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl text-sm font-semibold bg-white text-[#43236B] hover:bg-[#F0EBF6] transition"
            >
              Masuk ke Pemuda GMIM Finance
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/anggota-portal"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl text-sm font-semibold bg-[#68449A] text-white hover:bg-[#583786] border border-[#D8C8EC]/30 transition"
            >
              <UserCheck className="w-4 h-4" />
              Portal Anggota
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-auto bg-white border-t border-[#E9E3EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#746B7D]">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/logo-pemuda-gmim.png"
              alt="Logo Pemuda GMIM"
              className="w-7 h-7 rounded-full object-contain border border-[#D8C8EC] p-0.5"
            />
            <span className="font-semibold text-[#241B2D]">Pemuda GMIM Finance</span>
            <span>•</span>
            <span>Zona Waktu: WITA</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#fitur" className="hover:text-[#43236B]">Fitur</a>
            <a href="#keamanan" className="hover:text-[#43236B]">Keamanan</a>
            <Link href="/anggota-portal" className="hover:text-[#43236B]">Portal Anggota</Link>
            <Link href="/login" className="hover:text-[#43236B] font-semibold text-[#43236B]">Masuk</Link>
          </div>
          <p>© {year} Pemuda GMIM Finance</p>
        </div>
      </footer>
    </div>
  );
}

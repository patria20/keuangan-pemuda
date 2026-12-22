import Link from "next/link";
import { formatTanggalWIB } from "@/lib/formatters";
import { Church, ArrowRight, ShieldCheck, Database, LogIn, Layers } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function HomePage() {
  const today = formatTanggalWIB(new Date());

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-[#10182B] text-white select-none">
      <div className="max-w-3xl w-full bg-[#172A45] border border-[#253f64] rounded-2xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
        <div className="flex items-start justify-between border-b border-[#253f64] pb-6 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-[#19B99A]/20 text-[#19B99A] border border-[#19B99A]/30 rounded-xl">
              <Church className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                CHURCH FINANCE
              </h1>
              <p className="text-xs sm:text-sm text-[#8290A8] font-medium">
                Enterprise Financial Management &amp; Intelligence Platform
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex px-3 py-1 text-[11px] font-semibold bg-[#19B99A]/15 text-[#19B99A] border border-[#19B99A]/30 rounded-full font-mono">
            v3.0 ENTERPRISE
          </span>
        </div>

        <p className="text-sm text-slate-200 leading-relaxed mb-6">
          Platform perbendaharaan gereja berstandar enterprise dengan akuntansi{" "}
          <em>Double-Entry</em>, pemisahan dana terikat &amp; bebas, keuangan anggota, penganggaran
          &amp; simulasi <em>What-If</em>, pelaporan keuangan komprehensif, automasi Telegram &amp;
          Google Sheets, serta penasihat kecerdasan finansial yang diaudit.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
          <div className="p-4 rounded-xl bg-[#10182B] border border-[#253f64]">
            <span className="text-[11px] text-[#8290A8] flex items-center gap-1.5 font-medium">
              <Database className="w-3.5 h-3.5 text-[#19B99A]" /> Presisi Akuntansi
            </span>
            <p className="text-xs font-semibold text-white mt-1">
              Double-Entry Decimal(19, 2)
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#10182B] border border-[#253f64]">
            <span className="text-[11px] text-[#8290A8] flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-[#19B99A]" /> Keamanan &amp; Audit
            </span>
            <p className="text-xs font-semibold text-white mt-1">
              RBAC 8 Peran • Two-Person Rule
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#10182B] border border-[#253f64]">
            <span className="text-[11px] text-[#8290A8] flex items-center gap-1.5 font-medium">
              <Layers className="w-3.5 h-3.5 text-[#F2B544]" /> Tanggal Sistem
            </span>
            <p className="text-xs font-semibold text-white mt-1 truncate">{today}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <Link href="/dashboard" className="w-full sm:w-auto flex-1">
            <Button
              variant="primary"
              size="lg"
              className="w-full justify-between group"
              rightIcon={
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              }
            >
              Buka Executive Dashboard
            </Button>
          </Link>

          <Link href="/login" className="w-full sm:w-auto">
            <Button
              variant="secondary"
              size="lg"
              className="w-full"
              leftIcon={<LogIn className="w-4 h-4" />}
            >
              Login Sesi Resmi
            </Button>
          </Link>

          <Link href="/api/health" target="_blank" className="w-full sm:w-auto">
            <Button
              variant="outline"
              size="lg"
              className="w-full border-[#253f64] text-slate-200 hover:bg-[#10182B]"
            >
              Health API
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}

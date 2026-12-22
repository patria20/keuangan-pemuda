import Link from "next/link";
import { Church, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[var(--surface-base)] text-[var(--text-primary)]">
      <div className="max-w-md w-full p-8 rounded-2xl bg-[var(--surface-card)] border border-[var(--surface-border)] shadow-elevated text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-xl bg-[#19B99A]/15 text-[#19B99A] border border-[#19B99A]/30 flex items-center justify-center">
          <Church className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">404 — Halaman Tidak Ditemukan</h1>
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          Rute yang Anda tuju tidak tersedia di sistem Church Finance Intelligence Platform.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#19B99A] hover:bg-[#15a085] text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}

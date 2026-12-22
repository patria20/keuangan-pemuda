import * as React from "react";
import { Database, ShieldCheck } from "lucide-react";

interface PageFrameProps {
  title: string;
  description: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  dataSourceLabel?: string;
}

export const PageFrame: React.FC<PageFrameProps> = ({
  title,
  description,
  actions,
  children,
  dataSourceLabel = "Ledger Terintegrasi Double-Entry (PostgreSQL / Unified Ledger) • Audit Trail Aktif",
}) => {
  return (
    <div className="space-y-6">
      {/* Page Header & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[var(--surface-border)]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">{description}</p>
        </div>
        {actions && <div className="flex items-center gap-2 flex-wrap no-print">{actions}</div>}
      </div>

      {/* Main Content */}
      {children}

      {/* Mandatory Data Provenance Footer ("Prove the Number") */}
      <footer className="pt-4 mt-8 border-t border-[var(--surface-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <div className="flex items-center gap-1.5">
          <Database className="w-3.5 h-3.5 text-[#19B99A]" />
          <span>Sumber Data: {dataSourceLabel}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#19B99A]" />
          <span>Zona Waktu: Asia/Jakarta (WIB) • Standar Pelaporan Nirlaba Indonesia</span>
        </div>
      </footer>
    </div>
  );
};

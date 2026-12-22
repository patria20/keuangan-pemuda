"use client";

import * as React from "react";
import { PeriodFilter, DashboardFilterParams } from "@/modules/dashboard/dashboard-service";
import { Filter, Calendar, Landmark, RefreshCw } from "lucide-react";

interface DashboardFilterProps {
  currentFilters: DashboardFilterParams;
  onFilterChange: (filters: DashboardFilterParams) => void;
  fundOptions: Array<{ id: string; name: string }>;
  cashBankOptions: Array<{ id: string; name: string }>;
  onRefresh?: () => void;
}

export const DashboardFilter: React.FC<DashboardFilterProps> = ({
  currentFilters,
  onFilterChange,
  fundOptions,
  cashBankOptions,
  onRefresh,
}) => {
  const periods: Array<{ value: PeriodFilter; label: string }> = [
    { value: "TODAY", label: "Hari Ini" },
    { value: "LAST_7_DAYS", label: "7 Hari Terakhir" },
    { value: "THIS_MONTH", label: "Bulan Ini" },
    { value: "LAST_MONTH", label: "Bulan Sebelumnya" },
    { value: "THIS_YEAR", label: "Tahun Ini" },
    { value: "CUSTOM", label: "Rentang Tanggal Kustom" },
  ];

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--surface-card)] border border-[var(--surface-border)] shadow-card select-none text-xs no-print">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5 text-[var(--text-secondary)] font-semibold mr-1">
          <Filter className="w-3.5 h-3.5 text-[#19B99A]" />
          <span>Filter Global:</span>
        </div>

        {/* Period Dropdown */}
        <div className="flex items-center gap-1.5 bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg px-2.5 py-1.5">
          <Calendar className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          <select
            value={currentFilters.period || "THIS_MONTH"}
            onChange={(e) => {
              const p = e.target.value as PeriodFilter;
              onFilterChange({
                ...currentFilters,
                period: p,
                startDate: p === "CUSTOM" ? currentFilters.startDate || `${today.slice(0, 7)}-01` : undefined,
                endDate: p === "CUSTOM" ? currentFilters.endDate || today : undefined,
              });
            }}
            className="bg-transparent text-[var(--text-primary)] focus:outline-none cursor-pointer"
          >
            {periods.map((p) => (
              <option key={p.value} value={p.value} className="bg-[var(--surface-card)] text-[var(--text-primary)]">
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {/* Custom Date Range Pickers */}
        {currentFilters.period === "CUSTOM" && (
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={currentFilters.startDate || ""}
              max={currentFilters.endDate || today}
              onChange={(e) =>
                onFilterChange({ ...currentFilters, startDate: e.target.value })
              }
              className="px-2 py-1.5 bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg text-[var(--text-primary)]"
            />
            <span className="text-[var(--text-muted)]">s.d.</span>
            <input
              type="date"
              value={currentFilters.endDate || ""}
              min={currentFilters.startDate || undefined}
              max={today}
              onChange={(e) =>
                onFilterChange({ ...currentFilters, endDate: e.target.value })
              }
              className="px-2 py-1.5 bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg text-[var(--text-primary)]"
            />
          </div>
        )}

        {/* Fund Filter */}
        <div className="flex items-center gap-1.5 bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg px-2.5 py-1.5">
          <span className="text-[var(--text-muted)]">Pos Dana:</span>
          <select
            value={currentFilters.fundId || "ALL"}
            onChange={(e) =>
              onFilterChange({
                ...currentFilters,
                fundId: e.target.value,
              })
            }
            className="bg-transparent text-[var(--text-primary)] focus:outline-none cursor-pointer max-w-[165px] truncate"
          >
            <option value="ALL" className="bg-[var(--surface-card)] text-[var(--text-primary)]">
              Semua Pos Dana
            </option>
            {fundOptions.map((f) => (
              <option key={f.id} value={f.id} className="bg-[var(--surface-card)] text-[var(--text-primary)]">
                {f.name}
              </option>
            ))}
          </select>
        </div>

        {/* Cash / Bank Filter */}
        <div className="flex items-center gap-1.5 bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg px-2.5 py-1.5">
          <Landmark className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          <select
            value={currentFilters.cashBankId || "ALL"}
            onChange={(e) =>
              onFilterChange({
                ...currentFilters,
                cashBankId: e.target.value,
              })
            }
            className="bg-transparent text-[var(--text-primary)] focus:outline-none cursor-pointer max-w-[175px] truncate"
          >
            <option value="ALL" className="bg-[var(--surface-card)] text-[var(--text-primary)]">
              Semua Kas &amp; Bank
            </option>
            {cashBankOptions.map((cb) => (
              <option key={cb.id} value={cb.id} className="bg-[var(--surface-card)] text-[var(--text-primary)]">
                {cb.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--text-secondary)] font-medium transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Segarkan Data
        </button>
      )}
    </div>
  );
};

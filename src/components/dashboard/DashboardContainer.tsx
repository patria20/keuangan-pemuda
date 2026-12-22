"use client";

import * as React from "react";
import Link from "next/link";
import { Role } from "@prisma/client";
import type { ColumnDef } from "@tanstack/react-table";
import {
  DashboardService,
  DashboardFilterParams,
  DashboardOverviewResult,
  TransactionRecord,
  FundRecord,
  CashBankRecord,
  BudgetRecord,
} from "@/modules/dashboard/dashboard-service";
import { DashboardFilter } from "./DashboardFilter";
import { TrendChart } from "./TrendChart";
import { ExpenseCategoryChart } from "./ExpenseCategoryChart";
import { IncomeCompositionChart } from "./IncomeCompositionChart";
import { BudgetComparisonWidget } from "./BudgetComparisonWidget";
import { InsightsPanel } from "./InsightsPanel";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { formatRupiah, formatPersentase, formatTanggalWITA } from "@/lib/formatters";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowRight,
  ArrowDownCircle,
  ArrowUpCircle,
  ArrowLeftRight,
  PiggyBank,
  Landmark,
  Banknote,
  Smartphone,
  ShieldCheck,
} from "lucide-react";

interface DashboardContainerProps {
  initialData: {
    transactions: TransactionRecord[];
    funds: FundRecord[];
    cashBanks: CashBankRecord[];
    budgets: BudgetRecord[];
    categoryMap: Record<string, string>;
  };
  userRole?: Role;
}

type RecentTxRow = DashboardOverviewResult["recentTransactions"][number];

function getWalletIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("ovo") || lower.includes("gopay") || lower.includes("dana") || lower.includes("qris") || lower.includes("ewallet")) {
    return <Smartphone className="w-4 h-4 text-[#16866A]" />;
  }
  if (lower.includes("kas") || lower.includes("tunai") || lower.includes("brankas")) {
    return <Banknote className="w-4 h-4 text-[#D5A64A]" />;
  }
  return <Landmark className="w-4 h-4 text-[#43236B] dark:text-[#D8C8EC]" />;
}

const TX_TYPE_LABEL: Record<string, string> = {
  INCOME: "Pemasukan",
  EXPENSE: "Pengeluaran",
  TRANSFER: "Transfer",
  SAVINGS_DEPOSIT: "Setor Tabungan",
  SAVINGS_WITHDRAWAL: "Tarik Tabungan",
};

export const DashboardContainer: React.FC<DashboardContainerProps> = ({
  initialData,
  userRole = Role.TREASURER,
}) => {
  const [filters, setFilters] = React.useState<DashboardFilterParams>({
    period: "THIS_MONTH",
    fundId: "ALL",
    cashBankId: "ALL",
  });

  const [liveOverview, setLiveOverview] = React.useState<DashboardOverviewResult | null>(null);

  const fallbackOverview = React.useMemo(() => {
    return DashboardService.getDashboardOverview(userRole, filters, initialData);
  }, [filters, initialData, userRole]);

  const fetchLiveDashboard = React.useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (filters.period) qs.set("period", filters.period);
      if (filters.startDate) qs.set("startDate", filters.startDate);
      if (filters.endDate) qs.set("endDate", filters.endDate);
      if (filters.fundId) qs.set("fundId", filters.fundId);
      if (filters.cashBankId) qs.set("cashBankId", filters.cashBankId);

      const res = await fetch(`/api/dashboard?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.overview) {
        setLiveOverview(json.overview);
      }
    } catch {
      // Tetap gunakan data SSR awal bila gagal memuat ulang
    }
  }, [filters]);

  React.useEffect(() => {
    void fetchLiveDashboard();
  }, [fetchLiveDashboard]);

  const overview = liveOverview || fallbackOverview;

  const recentColumns = React.useMemo<ColumnDef<RecentTxRow>[]>(
    () => [
      {
        accessorKey: "txDate",
        header: "Tanggal",
        cell: ({ row }) => (
          <span className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
            {formatTanggalWITA(row.original.txDate)}
          </span>
        ),
      },
      {
        accessorKey: "description",
        header: "Keterangan",
        cell: ({ row }) => (
          <div className="min-w-[180px]">
            <p className="text-xs font-semibold text-[var(--text-primary)] line-clamp-1">
              {row.original.description}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] font-mono">{row.original.id}</p>
          </div>
        ),
      },
      {
        accessorKey: "txType",
        header: "Jenis",
        cell: ({ row }) => {
          const t = row.original.txType;
          const variant =
            t === "INCOME" || t === "SAVINGS_DEPOSIT"
              ? "income"
              : t === "EXPENSE" || t === "SAVINGS_WITHDRAWAL"
              ? "expense"
              : "info";
          return (
            <Badge variant={variant} size="sm">
              {TX_TYPE_LABEL[t] || t}
            </Badge>
          );
        },
      },
      {
        accessorKey: "amount",
        header: "Nominal",
        cell: ({ row }) => {
          const isOut =
            row.original.txType === "EXPENSE" || row.original.txType === "SAVINGS_WITHDRAWAL";
          return (
            <span
              className={`text-xs font-bold tabular-nums whitespace-nowrap ${
                isOut ? "text-[#E11D48]" : "text-[#16866A]"
              }`}
            >
              {isOut ? "-" : "+"}
              {formatRupiah(row.original.amount)}
            </span>
          );
        },
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) =>
          row.original.isReversed ? (
            <Badge variant="neutral" size="sm">
              Dibalik
            </Badge>
          ) : (
            <Badge variant="income" size="sm">
              Tercatat
            </Badge>
          ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <DashboardFilter
        currentFilters={filters}
        onFilterChange={setFilters}
        fundOptions={initialData.funds.map((f) => ({ id: f.id, name: f.name }))}
        cashBankOptions={initialData.cashBanks.map((cb) => ({ id: cb.id, name: cb.name }))}
        onRefresh={fetchLiveDashboard}
      />

      {/* Top KPI Cards — Terinspirasi OripioFin / Flowly / Kiranism */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Hero GMIM Purple Card: Total Saldo */}
        <div className="rounded-2xl p-5 bg-gradient-to-br from-[#43236B] to-[#68449A] text-white shadow-elevated flex flex-col justify-between min-h-[156px]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-white/80">Total Saldo Kas &amp; Bank</p>
              <p className="text-[11px] text-white/65 mt-0.5">
                {overview.cashBankBalances.length} akun aktif terdaftar
              </p>
            </div>
            <div className="p-2 rounded-xl bg-white/15 backdrop-blur-sm">
              <Wallet className="w-4 h-4 text-white" />
            </div>
          </div>

          <div className="my-3">
            <p className="text-2xl font-bold tracking-tight tabular-nums">
              {formatRupiah(overview.kpis.cashBank.amount)}
            </p>
          </div>

          <Link
            href="/keuangan/kas-bank"
            className="inline-flex items-center justify-between text-xs font-medium text-white/90 hover:text-white pt-2 border-t border-white/15 transition"
          >
            <span>Lihat rincian dompet</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* KPI 2: Pemasukan */}
        <Card className="rounded-2xl flex flex-col justify-between min-h-[156px]">
          <CardContent className="p-5 flex flex-col justify-between h-full">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">Total Pemasukan</p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  {overview.periodLabel}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-[#16866A]/10 text-[#16866A]">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>

            <div className="my-3 flex items-baseline gap-2 flex-wrap">
              <p className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatRupiah(overview.kpis.income.amount)}
              </p>
              {overview.kpis.income.changePercentage !== null && (
                <Badge variant="income" size="sm">
                  {overview.kpis.income.changePercentage >= 0 ? "+" : ""}
                  {formatPersentase(overview.kpis.income.changePercentage)}
                </Badge>
              )}
            </div>

            <Link
              href="/transaksi/pemasukan"
              className="inline-flex items-center justify-between text-xs font-medium text-[#16866A] hover:underline pt-2 border-t border-[var(--surface-border)]"
            >
              <span>Catat pemasukan baru</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </CardContent>
        </Card>

        {/* KPI 3: Pengeluaran */}
        <Card className="rounded-2xl flex flex-col justify-between min-h-[156px]">
          <CardContent className="p-5 flex flex-col justify-between h-full">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">Total Pengeluaran</p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  {overview.periodLabel}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-[#E11D48]/10 text-[#E11D48]">
                <TrendingDown className="w-4 h-4" />
              </div>
            </div>

            <div className="my-3 flex items-baseline gap-2 flex-wrap">
              <p className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatRupiah(overview.kpis.expense.amount)}
              </p>
              {overview.kpis.expense.changePercentage !== null && (
                <Badge variant="expense" size="sm">
                  {overview.kpis.expense.changePercentage >= 0 ? "+" : ""}
                  {formatPersentase(overview.kpis.expense.changePercentage)}
                </Badge>
              )}
            </div>

            <Link
              href="/transaksi/pengeluaran"
              className="inline-flex items-center justify-between text-xs font-medium text-[#E11D48] hover:underline pt-2 border-t border-[var(--surface-border)]"
            >
              <span>Catat pengeluaran</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </CardContent>
        </Card>

        {/* KPI 4: Surplus & Tabungan Titipan */}
        <Card className="rounded-2xl flex flex-col justify-between min-h-[156px]">
          <CardContent className="p-5 flex flex-col justify-between h-full">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Surplus / (Defisit)
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Dana Titipan: {formatRupiah(overview.kpis.restrictedFunds.amount)}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-[#D5A64A]/15 text-[#D5A64A]">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>

            <div className="my-3 flex items-baseline gap-2 flex-wrap">
              <p
                className={`text-2xl font-bold tabular-nums ${
                  overview.kpis.surplus.amount >= 0
                    ? "text-[#16866A]"
                    : "text-[#E11D48]"
                }`}
              >
                {formatRupiah(overview.kpis.surplus.amount)}
              </p>
              <Badge
                variant={overview.kpis.surplus.amount >= 0 ? "income" : "expense"}
                size="sm"
              >
                {overview.kpis.surplus.amount >= 0 ? "SURPLUS" : "DEFISIT"}
              </Badge>
            </div>

            <Link
              href="/laporan/aktivitas"
              className="inline-flex items-center justify-between text-xs font-medium text-[var(--text-primary)] hover:text-[#16866A] pt-2 border-t border-[var(--surface-border)]"
            >
              <span>Buka laporan keuangan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Middle Row: Wallet Grid + Quick Access (Left) & Cash Flow Chart (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          {/* Dompet & Rekening (My Wallet Grid) */}
          <Card className="rounded-2xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle>Dompet &amp; Rekening</CardTitle>
                <CardDescription>Saldo Kas Tunai, Bank, dan E-Wallet Pemuda</CardDescription>
              </div>
              <Link href="/transaksi/transfer">
                <Button variant="outline" size="sm">
                  Transfer
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {overview.cashBankBalances.slice(0, 4).map((cb) => (
                  <div
                    key={cb.id}
                    className="p-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-subtle)]/50 hover:border-[#16866A]/40 transition"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="p-1.5 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                        {getWalletIcon(cb.name)}
                      </div>
                      <Badge variant="income" size="sm">
                        Aktif
                      </Badge>
                    </div>
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {cb.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] font-mono truncate mb-2">
                      {cb.accountNumber || cb.code}
                    </p>
                    <p className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                      {formatRupiah(cb.currentBalance)}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Akses Cepat */}
          <Card className="rounded-2xl">
            <CardHeader className="pb-3">
              <CardTitle>Akses Cepat Bendahara</CardTitle>
              <CardDescription>Pencatatan harian tanpa alur persetujuan berbelit</CardDescription>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-2 gap-2.5">
              <Link href="/transaksi/pemasukan">
                <Button
                  variant="outline"
                  className="w-full justify-start h-10 text-xs"
                  leftIcon={<ArrowDownCircle className="w-4 h-4 text-[#16866A]" />}
                >
                  Tambah Pemasukan
                </Button>
              </Link>
              <Link href="/transaksi/pengeluaran">
                <Button
                  variant="outline"
                  className="w-full justify-start h-10 text-xs"
                  leftIcon={<ArrowUpCircle className="w-4 h-4 text-[#E11D48]" />}
                >
                  Catat Pengeluaran
                </Button>
              </Link>
              <Link href="/transaksi/transfer">
                <Button
                  variant="outline"
                  className="w-full justify-start h-10 text-xs"
                  leftIcon={<ArrowLeftRight className="w-4 h-4 text-[#43236B] dark:text-[#D8C8EC]" />}
                >
                  Transfer Saldo
                </Button>
              </Link>
              <Link href="/anggota/tabungan">
                <Button
                  variant="outline"
                  className="w-full justify-start h-10 text-xs"
                  leftIcon={<PiggyBank className="w-4 h-4 text-[#D5A64A]" />}
                >
                  Tabungan Anggota
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Cash Flow Chart */}
        <div className="lg:col-span-7">
          <TrendChart data={overview.trendChart} />
        </div>
      </div>

      {/* Category & Budget Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <IncomeCompositionChart categories={overview.incomeByCategory} />
        <ExpenseCategoryChart categories={overview.expenseByCategory} />
      </div>

      {/* Budget Realization & Financial Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BudgetComparisonWidget budgets={overview.budgetComparison} />
        <InsightsPanel insights={overview.insights} />
      </div>

      {/* Recent Activities with TanStack Table */}
      <Card className="rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Aktivitas Transaksi Terbaru</CardTitle>
            <CardDescription>
              Tabel interaktif menggunakan TanStack Table (pencarian &amp; pengurutan instan)
            </CardDescription>
          </div>
          <Link href="/transaksi">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Semua Riwayat
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={recentColumns}
            data={overview.recentTransactions || []}
            searchPlaceholder="Cari keterangan atau ID transaksi..."
            pageSize={6}
            emptyTitle="Belum Ada Transaksi"
            emptyDescription="Catat pemasukan, pengeluaran, atau transfer pertama Anda untuk melihat aktivitas di sini."
          />
        </CardContent>
      </Card>
    </div>
  );
};

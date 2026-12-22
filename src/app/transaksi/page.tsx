"use client";

/**
 * Pusat Transaksi — Enterprise Financial Command Center
 * Terhubung penuh ke GET /api/transactions & POST /api/transactions/reversals
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/DataTable";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  ArrowLeftRight,
  Clock,
  Download,
  Search,
  Eye,
  RefreshCw,
  TrendingUp,
  BookOpen,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/EmptyState";
import { PageFrame } from "@/components/ui/PageFrame";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { formatRupiah } from "@/lib/formatters";
import { TransactionFlowChart } from "@/components/transactions/TransactionFlowChart";
import {
  TransactionDetailModal,
  TransactionDetailData,
} from "@/components/transactions/TransactionDetailModal";
import { ReversalModal } from "@/components/transactions/ReversalModal";
import { useApp } from "@/components/providers/AppProviders";

type TxType = "INCOME" | "EXPENSE" | "TRANSFER" | "SAVINGS_DEPOSIT" | "SAVINGS_WITHDRAWAL" | "";
type ApprovalStatus =
  | "AUTO_APPROVED"
  | "APPROVED"
  | "PENDING_APPROVAL"
  | "REJECTED"
  | "CANCELLED"
  | "";

interface TxRow {
  id: string;
  txDate: string;
  txType: "INCOME" | "EXPENSE" | "TRANSFER" | "SAVINGS_DEPOSIT" | "SAVINGS_WITHDRAWAL";
  description: string;
  amount: number;
  categoryId: string;
  fundId: string;
  cashBankId: string;
  approvalStatus: ApprovalStatus;
  createdBy: string;
  approvedBy?: string;
  isReversed: boolean;
  reversalTxId?: string;
  reversalReason?: string;
  referenceNumber?: string;
  receiptUrl?: string;
  journal?: {
    batchId: string;
    lines: Array<{
      accountCode: string;
      accountName: string;
      debit: number;
      credit: number;
      description: string;
    }>;
  };
}

function getTxTypeBadge(type: TxType) {
  switch (type) {
    case "INCOME":
      return <Badge variant="income">Pemasukan</Badge>;
    case "EXPENSE":
      return <Badge variant="expense">Pengeluaran</Badge>;
    case "TRANSFER":
      return <Badge variant="info">Transfer</Badge>;
    case "SAVINGS_DEPOSIT":
    case "SAVINGS_WITHDRAWAL":
      return <Badge variant="warning">Titipan Anggota</Badge>;
    default:
      return <Badge variant="neutral">Lainnya</Badge>;
  }
}

function getStatusBadge(status: ApprovalStatus, isReversed: boolean, reversalTxId?: string) {
  if (isReversed) return <Badge variant="warning">Sudah Reversal</Badge>;
  if (reversalTxId && !isReversed) return <Badge variant="neutral">Counter-Entry</Badge>;
  switch (status) {
    case "AUTO_APPROVED":
      return <Badge variant="income">Otomatis Disetujui</Badge>;
    case "APPROVED":
      return <Badge variant="income">Disetujui</Badge>;
    case "PENDING_APPROVAL":
      return <Badge variant="warning">Menunggu Persetujuan</Badge>;
    case "REJECTED":
      return <Badge variant="expense">Ditolak</Badge>;
    case "CANCELLED":
      return <Badge variant="neutral">Dibatalkan</Badge>;
    default:
      return <Badge variant="neutral">-</Badge>;
  }
}

export default function PusatTransaksiPage() {
  const { showToast } = useApp();
  const [transactions, setTransactions] = useState<TxRow[]>([]);
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    txCount: 0,
    pendingApprovalCount: 0,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<TxType>("");
  const [filterStatus, setFilterStatus] = useState<ApprovalStatus>("");
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const [selectedTx, setSelectedTx] = useState<TxRow | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [reversalTargetId, setReversalTargetId] = useState<string | null>(null);
  const [isReversalOpen, setIsReversalOpen] = useState(false);

  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams();
      qs.set("page", String(page));
      qs.set("perPage", String(PER_PAGE));
      if (search.trim()) qs.set("search", search.trim());
      if (filterType) qs.set("txType", filterType);
      if (filterStatus) qs.set("approvalStatus", filterStatus);

      const res = await fetch(`/api/transactions?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal memuat transaksi.");
      }

      setTransactions(data.data || []);
      setSummary(
        data.summary || {
          totalIncome: 0,
          totalExpense: 0,
          txCount: 0,
          pendingApprovalCount: 0,
        }
      );
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalRecords(data.pagination?.total || 0);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memuat transaksi.");
    } finally {
      setIsLoading(false);
    }
  }, [page, search, filterType, filterStatus]);

  useEffect(() => {
    void fetchTransactions();
  }, [fetchTransactions]);

  const flowChartData = (() => {
    const byDate = new Map<string, { pemasukan: number; pengeluaran: number }>();
    for (const t of transactions) {
      if (t.isReversed || t.reversalTxId) continue;
      if (t.approvalStatus === "REJECTED" || t.approvalStatus === "CANCELLED") continue;
      const cur = byDate.get(t.txDate) || { pemasukan: 0, pengeluaran: 0 };
      if (t.txType === "INCOME") cur.pemasukan += t.amount;
      if (t.txType === "EXPENSE") cur.pengeluaran += t.amount;
      byDate.set(t.txDate, cur);
    }
    const entries = Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => ({
        date: date.slice(5),
        pemasukan: val.pemasukan,
        pengeluaran: val.pengeluaran,
      }));
    return entries.length > 0 ? entries : undefined;
  })();

  const handleExportCSV = useCallback(() => {
    const header = "ID Transaksi,Tanggal,Tipe,Deskripsi,Nominal (Rp),Status,Pos Dana,Rekening\n";
    const rows = transactions
      .map(
        (t) =>
          `${t.id},${t.txDate},${t.txType},"${t.description.replace(/"/g, '""')}",${t.amount},${t.approvalStatus},${t.fundId},${t.cashBankId}`
      )
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `transaksi-gereja-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("success", "File CSV transaksi berhasil diunduh.");
  }, [transactions, showToast]);

  async function handleExecuteReversal(txId: string, reason: string) {
    const res = await fetch("/api/transactions/reversals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ txId, reversalReason: reason }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Gagal memproses reversal.");
    }

    showToast("success", data.message || `Reversal transaksi ${txId} berhasil diposting.`);
    await fetchTransactions();
  }

  return (
    <PageFrame
      title="Pusat Transaksi Keuangan"
      description="Enterprise Financial Command Center — Seluruh arus kas, otorisasi bertingkat, reversal counter-entry, dan jurnal double-entry."
      actions={
        <>
          <Link href="/transaksi/pemasukan">
            <Button variant="primary" size="sm" leftIcon={<ArrowDownCircle className="w-4 h-4" />}>
              Catat Pemasukan
            </Button>
          </Link>
          <Link href="/transaksi/pengeluaran">
            <Button variant="danger" size="sm" leftIcon={<ArrowUpCircle className="w-4 h-4" />}>
              Catat Pengeluaran
            </Button>
          </Link>
          <Link href="/transaksi/transfer">
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeftRight className="w-4 h-4" />}>
              Transfer Dana
            </Button>
          </Link>
          <Link href="/transaksi/jurnal">
            <Button variant="outline" size="sm" leftIcon={<BookOpen className="w-4 h-4" />}>
              Jurnal Umum
            </Button>
          </Link>
        </>
      }
    >
      {/* KPI Band */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPIScorecard
          title="Total Pemasukan Bersih"
          valueFormatted={formatRupiah(summary.totalIncome)}
          period="Hasil Filter"
          comparisonLabel="Non-reversal & non-transfer"
          tooltip="Menghitung transaksi INCOME sah, mengecualikan transfer antar rekening, tabungan anggota, dan reversal."
          icon={<ArrowDownCircle className="w-4 h-4" />}
          accentColor="mint"
          statusLabel="AKTIF"
          statusVariant="income"
        />
        <KPIScorecard
          title="Total Pengeluaran Bersih"
          valueFormatted={formatRupiah(summary.totalExpense)}
          period="Hasil Filter"
          comparisonLabel="Disetujui & diposting"
          tooltip="Hanya mencakup beban pengeluaran sah (non-reversal, non-rejected)."
          icon={<ArrowUpCircle className="w-4 h-4" />}
          accentColor="rose"
          statusLabel="TERKONTROL"
          statusVariant="neutral"
        />
        <KPIScorecard
          title="Volume Transaksi Tercatat"
          valueFormatted={summary.txCount.toLocaleString("id-ID")}
          unit="ENTRI"
          period="Ledger Aktif"
          comparisonLabel="Termasuk jejak counter-entry"
          tooltip="Total rekaman transaksi dalam rentang filter, menjaga histori zero hard delete."
          icon={<ArrowLeftRight className="w-4 h-4" />}
          accentColor="navy"
        />
        <KPIScorecard
          title="Antrean Menunggu Otorisasi"
          valueFormatted={String(summary.pendingApprovalCount)}
          unit="PENGAJUAN"
          period="Tier 2 & Tier 3"
          comparisonLabel={
            summary.pendingApprovalCount > 0 ? "Perlu persetujuan" : "Semua antrean selesai"
          }
          tooltip="Transaksi > Rp 500.000 yang menunggu otorisasi Bendahara atau Gembala Sidang."
          icon={<Clock className="w-4 h-4" />}
          accentColor="amber"
          statusLabel={summary.pendingApprovalCount > 0 ? "MENUNGGU" : "BERSIH"}
          statusVariant={summary.pendingApprovalCount > 0 ? "warning" : "income"}
        />
      </div>

      {/* Main Flow Visualization */}
      <Card className="p-5">
        <div className="flex items-center justify-between border-b border-[var(--surface-border)] pb-3 mb-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#19B99A]" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Grafik Arus Kas Harian (Pemasukan vs Pengeluaran)
            </h3>
          </div>
          {summary.pendingApprovalCount > 0 && (
            <Link
              href="/transaksi/persetujuan"
              className="text-xs font-semibold text-[#F2B544] hover:underline"
            >
              Buka {summary.pendingApprovalCount} Antrean Persetujuan &rarr;
            </Link>
          )}
        </div>
        <TransactionFlowChart data={flowChartData} />
      </Card>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Cari ID, keterangan, pihak terkait, atau nomor bukti..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs border border-[var(--input-border)] rounded-lg bg-[var(--input-bg)] text-[var(--text-primary)] focus:outline-none focus:border-[#19B99A]"
            />
          </div>

          <select
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value as TxType);
              setPage(1);
            }}
            className="px-3 py-2 text-xs border border-[var(--input-border)] rounded-lg bg-[var(--input-bg)] text-[var(--text-primary)] focus:outline-none focus:border-[#19B99A]"
          >
            <option value="">Semua Jenis Transaksi</option>
            <option value="INCOME">Pemasukan (Income)</option>
            <option value="EXPENSE">Pengeluaran (Expense)</option>
            <option value="TRANSFER">Transfer Kas/Bank</option>
            <option value="SAVINGS_DEPOSIT">Setoran Titipan Anggota</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value as ApprovalStatus);
              setPage(1);
            }}
            className="px-3 py-2 text-xs border border-[var(--input-border)] rounded-lg bg-[var(--input-bg)] text-[var(--text-primary)] focus:outline-none focus:border-[#19B99A]"
          >
            <option value="">Semua Status Persetujuan</option>
            <option value="AUTO_APPROVED">Otomatis Disetujui</option>
            <option value="APPROVED">Disetujui</option>
            <option value="PENDING_APPROVAL">Menunggu Persetujuan</option>
            <option value="REJECTED">Ditolak</option>
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Ekspor CSV
          </Button>
        </div>
      </Card>

      {/* Error / Loading / Transaction TanStack Table */}
      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={fetchTransactions} />
      ) : (
        <Card className="p-4 sm:p-5">
          <DataTable
            columns={
              [
                {
                  accessorKey: "txDate",
                  header: "Tanggal & ID",
                  cell: ({ row }) => (
                    <div>
                      <p className="font-mono text-xs text-[#16866A] font-semibold">
                        {row.original.id}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {row.original.txDate}
                      </p>
                    </div>
                  ),
                },
                {
                  accessorKey: "description",
                  header: "Keterangan & Referensi",
                  cell: ({ row }) => (
                    <div className="max-w-xs">
                      <p className="text-xs text-[var(--text-primary)] font-medium truncate">
                        {row.original.description}
                      </p>
                      {row.original.referenceNumber && (
                        <p className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5">
                          Ref: {row.original.referenceNumber}
                        </p>
                      )}
                    </div>
                  ),
                },
                {
                  accessorKey: "txType",
                  header: "Jenis",
                  cell: ({ row }) => getTxTypeBadge(row.original.txType),
                },
                {
                  accessorKey: "amount",
                  header: "Nominal",
                  cell: ({ row }) => (
                    <span
                      className={`text-xs font-semibold tabular-nums font-mono ${
                        row.original.txType === "INCOME"
                          ? "text-[#16866A]"
                          : row.original.txType === "EXPENSE"
                          ? "text-[#E11D48]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {row.original.txType === "INCOME"
                        ? "+"
                        : row.original.txType === "EXPENSE"
                        ? "-"
                        : ""}
                      {formatRupiah(row.original.amount)}
                    </span>
                  ),
                },
                {
                  accessorKey: "fundId",
                  header: "Pos Dana & Rekening",
                  cell: ({ row }) => (
                    <div className="text-xs text-[var(--text-secondary)]">
                      <p className="font-semibold">{row.original.fundId}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {row.original.cashBankId}
                      </p>
                    </div>
                  ),
                },
                {
                  accessorKey: "approvalStatus",
                  header: "Status",
                  cell: ({ row }) =>
                    getStatusBadge(
                      row.original.approvalStatus,
                      row.original.isReversed,
                      row.original.reversalTxId
                    ),
                },
                {
                  id: "actions",
                  header: "Aksi",
                  enableSorting: false,
                  cell: ({ row }) => {
                    const tx = row.original;
                    return (
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          title="Lihat Detail Transaksi & Jurnal"
                          onClick={() => {
                            setSelectedTx(tx);
                            setIsDetailOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {!tx.isReversed &&
                          !tx.reversalTxId &&
                          (tx.approvalStatus === "APPROVED" ||
                            tx.approvalStatus === "AUTO_APPROVED") && (
                            <button
                              type="button"
                              title="Koreksi / Reversal"
                              onClick={() => {
                                setReversalTargetId(tx.id);
                                setIsReversalOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-[#D5A64A] hover:bg-[#D5A64A]/15 transition-colors"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          )}
                      </div>
                    );
                  },
                },
              ] as ColumnDef<TxRow>[]
            }
            data={transactions}
            showSearch={false}
            isLoading={isLoading}
            pageSize={PER_PAGE}
            emptyTitle="Tidak ada transaksi yang cocok"
            emptyDescription="Sesuaikan kriteria filter atau buat transaksi keuangan baru."
          />

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 mt-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-subtle)] text-xs">
              <p className="text-[var(--text-muted)]">
                Menampilkan {(page - 1) * PER_PAGE + 1}–
                {Math.min(page * PER_PAGE, totalRecords)} dari {totalRecords} transaksi
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-2.5 py-1 rounded border border-[var(--surface-border)] disabled:opacity-40 hover:bg-[var(--surface-hover)] text-[var(--text-primary)]"
                >
                  Sebelumnya
                </button>
                <span className="px-2 text-[var(--text-secondary)]">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-2.5 py-1 rounded border border-[var(--surface-border)] disabled:opacity-40 hover:bg-[var(--surface-hover)] text-[var(--text-primary)]"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </Card>
      )}

      <TransactionDetailModal
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedTx(null);
        }}
        tx={selectedTx as TransactionDetailData | null}
        onOpenReversal={(id) => {
          setReversalTargetId(id);
          setIsReversalOpen(true);
        }}
      />

      <ReversalModal
        isOpen={isReversalOpen}
        onClose={() => {
          setIsReversalOpen(false);
          setReversalTargetId(null);
        }}
        txId={reversalTargetId}
        onConfirm={handleExecuteReversal}
      />
    </PageFrame>
  );
}

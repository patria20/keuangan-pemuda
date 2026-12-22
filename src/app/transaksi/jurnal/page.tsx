"use client";

/**
 * Jurnal Keuangan (General Journal & Double-Entry Verification Viewer)
 * Group B: B. TRANSAKSI -> Jurnal Keuangan (/transaksi/jurnal)
 */

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Search, ArrowLeft, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/EmptyState";
import { PageFrame } from "@/components/ui/PageFrame";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { formatRupiah } from "@/lib/formatters";

interface JournalBatchTx {
  id: string;
  batchId: string;
  txDate: string;
  txType: string;
  description: string;
  approvalStatus: string;
  isReversed: boolean;
  journal?: {
    batchId: string;
    totalDebit: number;
    totalCredit: number;
    isBalanced: boolean;
    lines: Array<{
      accountCode: string;
      accountName: string;
      debit: number;
      credit: number;
      description: string;
    }>;
  };
}

export default function JurnalKeuanganPage() {
  const [rows, setRows] = useState<JournalBatchTx[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const loadJournals = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/transactions?perPage=100", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal memuat jurnal keuangan.");
      }
      setRows(data.data || []);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memuat jurnal.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadJournals();
  }, [loadJournals]);

  const filtered = rows.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.batchId.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.journal?.lines.some(
        (l) =>
          l.accountCode.toLowerCase().includes(q) ||
          l.accountName.toLowerCase().includes(q)
      )
    );
  });

  const postedBatches = filtered.filter(
    (r) => r.approvalStatus === "APPROVED" || r.approvalStatus === "AUTO_APPROVED"
  );
  const totalDebit = postedBatches.reduce((s, r) => s + (r.journal?.totalDebit || 0), 0);
  const totalCredit = postedBatches.reduce((s, r) => s + (r.journal?.totalCredit || 0), 0);
  const isAllBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

  return (
    <PageFrame
      title="Jurnal Keuangan Double-Entry"
      description="Daftar lengkap batch jurnal berpasangan (Debit = Kredit) untuk setiap transaksi yang dicatat di platform."
      actions={
        <Link href="/transaksi">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Pusat Transaksi
          </Button>
        </Link>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPIScorecard
          title="Total Debit Jurnal Posted"
          valueFormatted={formatRupiah(totalDebit)}
          period="Kumulatif Filter"
          comparisonLabel={`${postedBatches.length} batch diposting`}
          tooltip="Akumulasi seluruh baris Debit dari batch jurnal berstatus APPROVED / AUTO_APPROVED."
          icon={<BookOpen className="w-4 h-4" />}
          accentColor="mint"
        />
        <KPIScorecard
          title="Total Kredit Jurnal Posted"
          valueFormatted={formatRupiah(totalCredit)}
          period="Kumulatif Filter"
          comparisonLabel={`${postedBatches.length} batch diposting`}
          tooltip="Akumulasi seluruh baris Kredit dari batch jurnal berstatus APPROVED / AUTO_APPROVED."
          icon={<BookOpen className="w-4 h-4" />}
          accentColor="navy"
        />
        <KPIScorecard
          title="Status Keseimbangan Jurnal"
          valueFormatted={isAllBalanced ? "SEIMBANG" : "SELISIH"}
          unit="INVARIAN"
          period="Debit === Kredit"
          comparisonLabel={`Selisih: ${formatRupiah(Math.abs(totalDebit - totalCredit))}`}
          tooltip="Memastikan prinsip dasar akuntansi Σ Debit === Σ Kredit selalu terpenuhi."
          icon={
            isAllBalanced ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )
          }
          accentColor={isAllBalanced ? "mint" : "rose"}
          statusLabel={isAllBalanced ? "TERVERIFIKASI" : "ANOMALI"}
          statusVariant={isAllBalanced ? "income" : "expense"}
        />
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor batch (BTCH-...), kode akun (1101, 4101), nama akun, atau deskripsi..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[var(--input-border)] rounded-lg bg-[var(--input-bg)] text-[var(--text-primary)] focus:outline-none focus:border-[#19B99A]"
          />
        </div>
      </Card>

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={loadJournals} />
      ) : isLoading ? (
        <Card className="p-6 space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            title="Tidak ada batch jurnal"
            description="Tidak ditemukan entri jurnal yang cocok dengan kata kunci."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((tx) => (
            <Card key={tx.id} className="overflow-hidden">
              <div className="px-4 py-3 bg-[var(--surface-subtle)] border-b border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-[#19B99A]">{tx.batchId}</span>
                  <span className="text-[var(--text-muted)]">•</span>
                  <span className="font-mono text-[var(--text-secondary)]">{tx.id}</span>
                  <span className="text-[var(--text-muted)]">•</span>
                  <span className="text-[var(--text-muted)]">{tx.txDate}</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {tx.description}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {tx.isReversed && <Badge variant="warning">Reversal Linked</Badge>}
                  <Badge
                    variant={
                      tx.approvalStatus === "APPROVED" || tx.approvalStatus === "AUTO_APPROVED"
                        ? "income"
                        : tx.approvalStatus === "REJECTED"
                        ? "expense"
                        : "warning"
                    }
                  >
                    {tx.approvalStatus}
                  </Badge>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[var(--surface-border)] text-[var(--text-muted)]">
                      <th className="text-left px-4 py-2">Kode Akun</th>
                      <th className="text-left px-4 py-2">Nama Akun &amp; Keterangan</th>
                      <th className="text-right px-4 py-2">Debit</th>
                      <th className="text-right px-4 py-2">Kredit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--surface-border)]/60">
                    {tx.journal?.lines.map((line, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2 font-mono font-semibold text-[var(--text-primary)]">
                          {line.accountCode}
                        </td>
                        <td className="px-4 py-2">
                          <span className="font-medium text-[var(--text-primary)]">
                            {line.accountName}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)] block">
                            {line.description}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-right font-mono tabular-nums text-[#19B99A]">
                          {line.debit > 0 ? formatRupiah(line.debit) : "-"}
                        </td>
                        <td className="px-4 py-2 text-right font-mono tabular-nums text-[#F15B78]">
                          {line.credit > 0 ? formatRupiah(line.credit) : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageFrame>
  );
}

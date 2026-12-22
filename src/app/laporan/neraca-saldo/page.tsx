"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { ReportExportBar } from "@/components/reports/ReportExportBar";
import { formatRupiah } from "@/lib/formatters";

export default function NeracaSaldoPage() {
  const [tb, setTb] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/laporan?type=trialbalance", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setTb(json.data);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Neraca Saldo (Trial Balance)"
      description="Verifikasi keseimbangan total Debit dan total Kredit seluruh akun buku besar yang aktif."
      actions={<ReportExportBar excelHref="/api/laporan?type=trialbalance&format=excel" />}
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading || !tb ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Neraca Saldo Terkonsolidasi</CardTitle>
              <Badge variant={tb.isBalanced ? "income" : "expense"}>
                {tb.isBalanced ? "SEIMBANG (DEBIT === KREDIT)" : "TIDAK SEIMBANG"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Kode</th>
                  <th className="text-left px-4 py-2.5">Nama Akun</th>
                  <th className="text-left px-4 py-2.5">Kategori</th>
                  <th className="text-right px-4 py-2.5">Total Debit</th>
                  <th className="text-right px-4 py-2.5">Total Kredit</th>
                  <th className="text-right px-4 py-2.5">Saldo Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {tb.rows.map((r: any) => (
                  <tr key={r.accountCode}>
                    <td className="px-4 py-2.5 font-mono font-bold text-[#19B99A]">{r.accountCode}</td>
                    <td className="px-4 py-2.5 font-semibold">{r.accountName}</td>
                    <td className="px-4 py-2.5"><Badge variant="info" size="sm">{r.category}</Badge></td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(r.totalDebit)}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(r.totalCredit)}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums">{formatRupiah(r.endingBalance)}</td>
                  </tr>
                ))}
                <tr className="bg-[var(--surface-subtle)] font-bold">
                  <td colSpan={3} className="px-4 py-3">TOTAL KESELURUHAN</td>
                  <td className="px-4 py-3 text-right font-mono text-[#19B99A] tabular-nums">{formatRupiah(tb.totalDebit)}</td>
                  <td className="px-4 py-3 text-right font-mono text-[#F15B78] tabular-nums">{formatRupiah(tb.totalCredit)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">Selisih: {formatRupiah(Math.abs(tb.totalDebit - tb.totalCredit))}</td>
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}

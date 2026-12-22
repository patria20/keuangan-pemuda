"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { ReportExportBar } from "@/components/reports/ReportExportBar";
import { formatRupiah } from "@/lib/formatters";
import { TrendingDown } from "lucide-react";

export default function LaporanPengeluaranPage() {
  const [report, setReport] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/laporan?type=summary", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setReport(json.data);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  const expRows = report?.netTransactions?.filter((t: any) => t.txType === "EXPENSE") || [];
  const total = expRows.reduce((s: number, t: any) => s + t.amount, 0);

  return (
    <PageFrame
      title="Laporan Pengeluaran Gereja"
      description="Laporan resmi belanja operasional, honorarium, utilitas, diakonia, dan kegiatan yang telah disetujui."
      actions={<ReportExportBar excelHref="/api/laporan?type=summary&format=excel" />}
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <KPIScorecard
              isHero
              title="Total Pengeluaran Disetujui"
              valueFormatted={formatRupiah(total)}
              period="Non-Reversal"
              comparisonLabel={`${expRows.length} transaksi pengeluaran`}
              tooltip="Hanya mencakup pengeluaran berstatus APPROVED atau AUTO_APPROVED."
              icon={<TrendingDown className="w-5 h-5" />}
              accentColor="rose"
            />
            <Card className="p-5 space-y-2 text-xs">
              <CardTitle>Ringkasan per Kategori Belanja</CardTitle>
              {(report.expenseDetails || []).map((c: any) => (
                <div key={c.categoryId} className="flex justify-between py-1 border-b border-[var(--surface-border)] last:border-0">
                  <span>{c.categoryName}</span>
                  <span className="font-mono font-bold tabular-nums">{formatRupiah(c.amount)}</span>
                </div>
              ))}
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Rincian Transaksi Pengeluaran</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                    <th className="text-left px-4 py-2.5">Tanggal</th>
                    <th className="text-left px-4 py-2.5">ID Transaksi</th>
                    <th className="text-left px-4 py-2.5">Deskripsi</th>
                    <th className="text-left px-4 py-2.5">Pos Dana</th>
                    <th className="text-right px-4 py-2.5">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {expRows.map((r: any) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5">{r.txDate}</td>
                      <td className="px-4 py-2.5 font-mono text-[#19B99A]">{r.id}</td>
                      <td className="px-4 py-2.5 font-medium">{r.description}</td>
                      <td className="px-4 py-2.5">{r.fundId}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-[#F15B78] tabular-nums">{formatRupiah(r.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </PageFrame>
  );
}

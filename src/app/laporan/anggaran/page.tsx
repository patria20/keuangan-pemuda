"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { ReportExportBar } from "@/components/reports/ReportExportBar";
import { formatRupiah, formatPersentase } from "@/lib/formatters";

export default function LaporanAnggaranPage() {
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

  const budgets = report?.budgets || [];

  return (
    <PageFrame
      title="Laporan Realisasi & Varians Anggaran"
      description="Laporan perbandingan pagu anggaran disetujui terhadap realisasi pengeluaran per mata anggaran."
      actions={<ReportExportBar excelHref="/api/laporan?type=summary&format=excel" />}
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Evaluasi Penyerapan Anggaran Tahun Buku 2026</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Mata Anggaran</th>
                  <th className="text-right px-4 py-2.5">Plafon Disetujui</th>
                  <th className="text-right px-4 py-2.5">Realisasi</th>
                  <th className="text-right px-4 py-2.5">Sisa Plafon</th>
                  <th className="text-right px-4 py-2.5">Serapan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {budgets.map((b: any) => (
                  <tr key={b.id}>
                    <td className="px-4 py-2.5 font-semibold">{b.categoryName}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(b.approvedAmount)}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(b.actualAmount)}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(b.remainingAmount)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <Badge variant={b.utilizationPercentage >= 100 ? "expense" : b.utilizationPercentage >= 85 ? "warning" : "income"} size="sm">
                        {formatPersentase(b.utilizationPercentage)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}

"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";

export default function PerbandinganSkenarioPage() {
  const [scenarios, setScenarios] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/intelligence?section=scenarios", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setScenarios(json.data || []);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Perbandingan Skenario Keputusan"
      description="Bandingkan skenario simulasi yang telah disimpan secara berdampingan untuk mendukung rapat majelis."
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Skenario Tersimpan ({scenarios.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Nama Skenario &amp; Horizon</th>
                  <th className="text-left px-4 py-2.5">Asumsi Diubah</th>
                  <th className="text-right px-4 py-2.5">Surplus / (Defisit)</th>
                  <th className="text-right px-4 py-2.5">Saldo Akhir Kas</th>
                  <th className="text-center px-4 py-2.5">Tingkat Risiko</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {scenarios.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[var(--text-primary)]">{s.input.name}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{s.input.horizonMonths} bulan • {s.id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>Pemasukan: {s.input.incomeChangePct}% • Beban: {s.input.expenseChangePct}%</p>
                      <p className="text-[11px] text-[var(--text-muted)]">Capex: {formatRupiah(s.input.extraCapitalOutflow)}</p>
                    </td>
                    <td className={`px-4 py-3 text-right font-mono font-bold tabular-nums ${s.projected.netSurplus >= 0 ? "text-[#19B99A]" : "text-[#F15B78]"}`}>
                      {formatRupiah(s.projected.netSurplus)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                      {formatRupiah(s.projected.endingCashBalance)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={s.riskLevel === "RENDAH" ? "income" : s.riskLevel === "SEDANG" ? "warning" : "expense"} size="sm">
                        {s.riskLevel}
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

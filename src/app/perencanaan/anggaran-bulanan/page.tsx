"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";

export default function AnggaranBulananPage() {
  const [budgets, setBudgets] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/perencanaan", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setBudgets(json.budgets || []);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Anggaran Bulanan & Kontrol Varians"
      description="Breakdown pagu bulanan (plafon tahunan / 12) dibandingkan terhadap belanja aktual berjalan serta komitmen tertunda."
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Pemantauan Pagu Bulanan vs Komitmen &amp; Realisasi</CardTitle>
            <CardDescription>Komitmen mencakup transaksi PENDING_APPROVAL yang telah diajukan</CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Mata Anggaran</th>
                  <th className="text-right px-4 py-2.5">Pagu Bulanan (Prorata)</th>
                  <th className="text-right px-4 py-2.5">Realisasi Diposting</th>
                  <th className="text-right px-4 py-2.5">Komitmen Pending</th>
                  <th className="text-right px-4 py-2.5">Serapan Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {budgets.map((b) => {
                  const monthlyCap = Math.round(b.approvedAmount / 12);
                  const pctMonthly = monthlyCap > 0 ? ((b.actualAmount + b.committedAmount) / monthlyCap) * 100 : 0;
                  return (
                    <tr key={b.id}>
                      <td className="px-4 py-2.5 font-semibold">{b.categoryName}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(monthlyCap)}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(b.actualAmount)}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-[#D5A64A] tabular-nums">{formatRupiah(b.committedAmount)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <Badge variant={pctMonthly > 100 ? "expense" : pctMonthly >= 85 ? "warning" : "income"} size="sm">
                          {formatPersentase(pctMonthly)}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}

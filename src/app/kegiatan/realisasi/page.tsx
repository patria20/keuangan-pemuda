"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";

export default function RealisasiKegiatanPage() {
  const [programs, setPrograms] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/kegiatan", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setPrograms(json.programs || []);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Realisasi & Varians Anggaran Kegiatan"
      description="Perbandingan langsung antara pagu anggaran disetujui dan pengeluaran aktual per kegiatan."
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Monitoring Serapan &amp; Sisa Dana Kegiatan</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Kegiatan</th>
                  <th className="text-right px-4 py-2.5">Anggaran</th>
                  <th className="text-right px-4 py-2.5">Realisasi</th>
                  <th className="text-right px-4 py-2.5">Sisa / (Selisih)</th>
                  <th className="text-right px-4 py-2.5">Serapan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {programs.map((p) => {
                  const variance = p.budgetApproved - p.actualSpent;
                  const pct = p.budgetApproved > 0 ? (p.actualSpent / p.budgetApproved) * 100 : 0;
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-semibold">{p.name}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(p.budgetApproved)}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(p.actualSpent)}</td>
                      <td className={`px-4 py-2.5 text-right font-mono font-bold tabular-nums ${variance >= 0 ? "text-[#19B99A]" : "text-[#F15B78]"}`}>
                        {formatRupiah(variance)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Badge variant={pct > 100 ? "expense" : pct >= 85 ? "warning" : "income"} size="sm">
                          {formatPersentase(pct)}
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

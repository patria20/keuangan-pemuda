"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { ReportExportBar } from "@/components/reports/ReportExportBar";
import { formatRupiah } from "@/lib/formatters";

export default function LaporanDanaTerikatPage() {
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

  const restricted = (report?.funds || []).filter((f: any) => f.type !== "UNRESTRICTED");

  return (
    <PageFrame
      title="Laporan Posisi Dana Terikat"
      description="Laporan pertanggungjawaban saldo dan alokasi setiap pos dana terikat gereja."
      actions={<ReportExportBar excelHref="/api/laporan?type=summary&format=excel" />}
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Rekapitulasi Dana Terikat &amp; Titipan</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">ID &amp; Nama Pos Dana</th>
                  <th className="text-left px-4 py-2.5">Jenis Pembatasan</th>
                  <th className="text-right px-4 py-2.5">Saldo Awal</th>
                  <th className="text-right px-4 py-2.5">Komitmen</th>
                  <th className="text-right px-4 py-2.5">Saldo Tersedia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {restricted.map((f: any) => (
                  <tr key={f.id}>
                    <td className="px-4 py-2.5 font-semibold">{f.name} ({f.id})</td>
                    <td className="px-4 py-2.5"><Badge variant="warning" size="sm">{f.type}</Badge></td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(f.openingBalance)}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(f.allocatedAmount)}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-[#19B99A] tabular-nums">{formatRupiah(f.currentBalance)}</td>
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

"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { ReportExportBar } from "@/components/reports/ReportExportBar";
import { formatRupiah } from "@/lib/formatters";

export default function LaporanTabunganAnggotaPage() {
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

  const members = report?.members || [];
  const totalSavings = members.reduce((s: number, m: any) => s + m.savingsBalance, 0);

  return (
    <PageFrame
      title="Laporan Saldo Tabungan Anggota (Akun 2101)"
      description="Daftar resmi kewajiban titipan tabungan jemaat pada neraca gereja."
      actions={<ReportExportBar excelHref="/api/laporan?type=summary&format=excel" />}
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Total Kewajiban Titipan: {formatRupiah(totalSavings)}</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Kode Anggota</th>
                  <th className="text-left px-4 py-2.5">Nama Jemaat</th>
                  <th className="text-left px-4 py-2.5">Wilayah</th>
                  <th className="text-right px-4 py-2.5">Saldo Tabungan (2101)</th>
                  <th className="text-right px-4 py-2.5">Iuran Komisi (2103)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {members.map((m: any) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 font-mono text-[#19B99A]">{m.memberCode}</td>
                    <td className="px-4 py-2.5 font-semibold">{m.fullName}</td>
                    <td className="px-4 py-2.5">{m.wilayah}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums">{formatRupiah(m.savingsBalance)}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(m.duesBalance)}</td>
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

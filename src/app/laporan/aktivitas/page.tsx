"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { ReportExportBar } from "@/components/reports/ReportExportBar";
import { formatRupiah } from "@/lib/formatters";

export default function LaporanAktivitasDanNeracaPage() {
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

  return (
    <PageFrame
      title="Laporan Aktivitas & Posisi Keuangan (ISAK 35)"
      description="Pemisahan Aset Neto Tanpa Pembatasan (Bebas) dan Dengan Pembatasan (Dana Terikat) serta Neraca Posisi Keuangan."
      actions={<ReportExportBar excelHref="/api/laporan?type=summary&format=excel" />}
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading || !report ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Laporan Aktivitas (Perubahan Aset Neto)</CardTitle>
              <CardDescription>Pengelompokan pendapatan &amp; beban berdasarkan pembatasan dana</CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                    <th className="text-left px-4 py-2.5">Uraian Aktivitas</th>
                    <th className="text-right px-4 py-2.5">Tanpa Pembatasan</th>
                    <th className="text-right px-4 py-2.5">Dengan Pembatasan</th>
                    <th className="text-right px-4 py-2.5">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold">Total Pendapatan &amp; Sumbangan</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(report.isak35Activity.unrestrictedIncome)}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(report.isak35Activity.restrictedIncome)}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-[#16866A] tabular-nums">{formatRupiah(report.isak35Activity.totalIncome)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold">Total Beban Pelayanan &amp; Operasional</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">({formatRupiah(report.isak35Activity.unrestrictedExpense)})</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">({formatRupiah(report.isak35Activity.restrictedExpense)})</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-[#E11D48] tabular-nums">({formatRupiah(report.isak35Activity.totalExpense)})</td>
                  </tr>
                  <tr className="bg-[var(--surface-subtle)] font-bold">
                    <td className="px-4 py-3">Kenaikan / (Penurunan) Aset Neto</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatRupiah(report.isak35Activity.netChangeUnrestricted)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatRupiah(report.isak35Activity.netChangeRestricted)}</td>
                    <td className="px-4 py-3 text-right font-mono text-[#16866A] tabular-nums">{formatRupiah(report.isak35Activity.totalNetChange)}</td>
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Laporan Posisi Keuangan (Neraca)</CardTitle>
              <CardDescription>Total Aset = Total Liabilitas Kustodian + Total Aset Neto</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="space-y-2">
                <h4 className="font-bold uppercase text-[var(--text-muted)]">Aset Lancar (Kas &amp; Bank)</h4>
                {report.balanceSheet.assets.map((a: any) => (
                  <div key={a.code} className="flex justify-between py-1.5 border-b border-[var(--surface-border)]">
                    <span>{a.code} — {a.name}</span>
                    <span className="font-mono font-semibold tabular-nums">{formatRupiah(a.amount)}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 font-bold text-sm">
                  <span>TOTAL ASET</span>
                  <span className="font-mono text-[#16866A] tabular-nums">{formatRupiah(report.balanceSheet.totalAssets)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold uppercase text-[var(--text-muted)]">Liabilitas &amp; Aset Neto</h4>
                {report.balanceSheet.liabilities.map((l: any) => (
                  <div key={l.code} className="flex justify-between py-1.5 border-b border-[var(--surface-border)]">
                    <span>{l.code} — {l.name}</span>
                    <span className="font-mono font-semibold tabular-nums">{formatRupiah(l.amount)}</span>
                  </div>
                ))}
                {report.balanceSheet.netAssets.map((n: any) => (
                  <div key={n.name} className="flex justify-between py-1.5 border-b border-[var(--surface-border)]">
                    <span>{n.name}</span>
                    <span className="font-mono font-semibold tabular-nums">{formatRupiah(n.amount)}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 font-bold text-sm">
                  <span>TOTAL LIABILITAS + ASET NETO</span>
                  <span className="font-mono text-[#16866A] tabular-nums">
                    {formatRupiah(report.balanceSheet.totalLiabilities + report.balanceSheet.totalNetAssets)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <p className="text-[11px] text-[var(--text-muted)]">{report.policyNote}</p>
        </div>
      )}
    </PageFrame>
  );
}

"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { ReportExportBar } from "@/components/reports/ReportExportBar";
import { formatRupiah } from "@/lib/formatters";

export default function LaporanArusKasPage() {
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

  const cf = report?.cashFlows;

  return (
    <PageFrame
      title="Laporan Arus Kas (Statement of Cash Flows)"
      description="Ikhtisar arus kas masuk dan keluar dari aktivitas operasional gereja, kustodian anggota, serta posisi kas akhir."
      actions={<ReportExportBar excelHref="/api/laporan?type=summary&format=excel" />}
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading || !cf ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Laporan Arus Kas Terkonsolidasi</CardTitle>
            <CardDescription>Transfer internal antar rekening kas/bank ({formatRupiah(cf.internalTransfersVolume)}) bersifat netral dan tidak mengubah kas total</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-[var(--surface-border)]">
              <span>Arus Kas Masuk Aktivitas Operasional (Persembahan &amp; Donasi)</span>
              <span className="font-mono font-bold text-[#19B99A] tabular-nums">{formatRupiah(cf.operatingInflow)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[var(--surface-border)]">
              <span>Arus Kas Keluar Aktivitas Operasional &amp; Pelayanan</span>
              <span className="font-mono font-bold text-[#F15B78] tabular-nums">({formatRupiah(cf.operatingOutflow)})</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[var(--surface-border)]">
              <span>Arus Kas Bersih Titipan Kustodian Anggota (Akun 2101/2103)</span>
              <span className="font-mono font-bold tabular-nums">{formatRupiah(cf.custodialNetInflow)}</span>
            </div>
            <div className="flex justify-between py-3 bg-[var(--surface-subtle)] px-4 rounded-xl font-bold text-base">
              <span>Total Posisi Saldo Kas &amp; Bank Saat Ini</span>
              <span className="font-mono text-[#19B99A] tabular-nums">{formatRupiah(report.balanceSheet.totalAssets)}</span>
            </div>
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}

"use client";

import * as React from "react";
import { ShieldAlert, AlertTriangle } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState, EmptyState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";

export default function AnalisisRisikoPage() {
  const [anomalies, setAnomalies] = React.useState<any>(null);
  const [health, setHealth] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    Promise.all([
      fetch("/api/intelligence?section=anomalies", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/intelligence?section=health", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([a, h]) => {
        if (!a.success || !h.success) throw new Error(a.error || h.error);
        setAnomalies(a.data);
        setHealth(h.data);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Analisis Risiko & Deteksi Anomali Transaksi"
      description="Control chart statistik (mean + 1,5·SD), deteksi pengeluaran di atas ambang kendali, dan matriks mitigasi risiko."
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading || !anomalies || !health ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KPIScorecard
              title="Rata-rata Belanja Per Transaksi"
              valueFormatted={formatRupiah(anomalies.meanExpense)}
              period="Statistik Historis"
              comparisonLabel={`Simpangan Baku: ${formatRupiah(anomalies.stdDevExpense)}`}
              tooltip="Nilai rata-rata transaksi pengeluaran sah."
              icon={<ShieldAlert className="w-4 h-4" />}
              accentColor="navy"
            />
            <KPIScorecard
              title="Batas Kendali Atas (UCL)"
              valueFormatted={formatRupiah(anomalies.upperControlLimit)}
              period="Control Chart"
              comparisonLabel="Mean + 1,5 × Standar Deviasi"
              tooltip="Transaksi di atas UCL ditandai sebagai outlier statistik untuk ditinjau."
              icon={<AlertTriangle className="w-4 h-4" />}
              accentColor="amber"
            />
            <KPIScorecard
              title="Temuan Penanda Anomali"
              valueFormatted={String(anomalies.flags.length)}
              unit="TEMUAN"
              period="Pemindaian Aktif"
              comparisonLabel="Outlier & transaksi bernilai besar"
              tooltip="Jumlah transaksi yang memerlukan verifikasi dokumen pendukung."
              icon={<AlertTriangle className="w-4 h-4" />}
              accentColor={anomalies.flags.length > 0 ? "amber" : "mint"}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Daftar Anomali &amp; Transaksi Bernilai Besar</CardTitle>
              <CardDescription>Pemeriksaan statistik deterministik tanpa modifikasi data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {anomalies.flags.length === 0 ? (
                <EmptyState title="Tidak ada anomali terdeteksi" description="Seluruh transaksi berada dalam batas kendali normal." />
              ) : (
                anomalies.flags.map((f: any) => (
                  <div key={f.id} className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#19B99A]">{f.txId}</span>
                        <Badge variant={f.severity === "HIGH" ? "expense" : f.severity === "MEDIUM" ? "warning" : "info"} size="sm">
                          {f.anomalyType}
                        </Badge>
                        <span className="text-[var(--text-muted)]">{f.txDate}</span>
                      </div>
                      <p className="font-semibold text-[var(--text-primary)] mt-1">{f.description}</p>
                      <p className="text-[var(--text-muted)]">{f.explanation}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-base font-bold font-mono tabular-nums text-[#F15B78]">{formatRupiah(f.amount)}</p>
                      <p className="text-[11px] font-mono text-[var(--text-muted)]">Z-Score: {f.zScore}</p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Matriks Mitigasi Risiko Perbendaharaan</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                    <th className="text-left px-4 py-2.5">Risiko</th>
                    <th className="text-center px-4 py-2.5">Kemungkinan</th>
                    <th className="text-center px-4 py-2.5">Dampak</th>
                    <th className="text-left px-4 py-2.5">Kontrol Mitigasi Sistem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {health.riskMatrix.map((r: any) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5 font-semibold">{r.riskName}</td>
                      <td className="px-4 py-2.5 text-center"><Badge variant="warning" size="sm">{r.likelihood}</Badge></td>
                      <td className="px-4 py-2.5 text-center"><Badge variant={r.impact === "TINGGI" ? "expense" : "info"} size="sm">{r.impact}</Badge></td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">{r.mitigation}</td>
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

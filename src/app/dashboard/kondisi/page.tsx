"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import { ShieldCheck, AlertTriangle, CheckCircle2, HeartPulse } from "lucide-react";

export default function KondisiKeuanganPage() {
  const [health, setHealth] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/intelligence?section=health", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setHealth(json.data);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Kondisi Kesehatan Keuangan Gereja"
      description="Skor kesehatan keuangan menyeluruh, verifikasi perlindungan dana terikat, dan ketahanan likuiditas."
    >
      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : err || !health ? (
        <ErrorState message={err || "Gagal menghitung skor kesehatan keuangan."} />
      ) : (
        <div className="space-y-6">
          <Card elevated className="p-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <div className="flex items-center gap-2">
                  <HeartPulse className="w-5 h-5 text-[#19B99A]" />
                  <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
                    COMPOSITE FINANCIAL HEALTH INDEX
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-[var(--text-primary)]">
                  Status Kesehatan Keuangan: {health.gradeLabel}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {health.summary}
                </p>
              </div>

              <div className="flex items-center gap-5 bg-[var(--surface-subtle)] border border-[var(--surface-border)] rounded-2xl p-5">
                <div className="text-center">
                  <p className="text-4xl font-extrabold text-[#19B99A] tabular-nums">
                    {health.overallScore}
                  </p>
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">DARI 100</p>
                </div>
                <div className="space-y-1 text-xs">
                  <Badge variant={health.overallScore >= 75 ? "income" : health.overallScore >= 50 ? "warning" : "expense"}>
                    {health.statusBadge}
                  </Badge>
                  <p className="text-[var(--text-muted)]">Periode: {health.period}</p>
                </div>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {health.pillars.map((p: any) => (
              <Card key={p.id} className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {p.score >= 75 ? (
                      <CheckCircle2 className="w-4 h-4 text-[#19B99A]" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#F2B544]" />
                    )}
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{p.name}</h3>
                  </div>
                  <span className="font-mono font-bold text-sm tabular-nums text-[var(--text-primary)]">
                    {p.score}/100
                  </span>
                </div>
                <div className="w-full h-2 bg-[var(--surface-border)] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      p.score >= 75 ? "bg-[#19B99A]" : p.score >= 50 ? "bg-[#F2B544]" : "bg-[#F15B78]"
                    }`}
                    style={{ width: `${p.score}%` }}
                  />
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{p.detail}</p>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                  Metrik Aktual: {p.metricValue}
                </p>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#19B99A]" />
                <div>
                  <CardTitle>Audit Kepatuhan Dana Terikat &amp; Kas</CardTitle>
                  <CardDescription>
                    Verifikasi kecukupan kas bank terhadap seluruh kewajiban dana terikat &amp; titipan jemaat
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)]">
                <span className="text-[var(--text-muted)]">Total Likuiditas Kas &amp; Bank</span>
                <p className="text-lg font-bold tabular-nums mt-1 text-[var(--text-primary)]">
                  {formatRupiah(health.custodyCheck.totalCash)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)]">
                <span className="text-[var(--text-muted)]">Total Kewajiban Dana Terikat &amp; Titipan</span>
                <p className="text-lg font-bold tabular-nums mt-1 text-[#F2B544]">
                  {formatRupiah(health.custodyCheck.totalRestricted)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)]">
                <span className="text-[var(--text-muted)]">Rasio Cakupan Kas Terikat</span>
                <p className="text-lg font-bold tabular-nums mt-1 text-[#19B99A]">
                  {formatPersentase(health.custodyCheck.coverageRatioPct)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </PageFrame>
  );
}

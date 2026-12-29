"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PermissionDenied } from "@/components/ui/PermissionDenied";
import { Activity, RefreshCw, AlertTriangle, CheckCircle2, XCircle, Clock } from "lucide-react";

type HealthStatus = "NORMAL" | "PERLU_PERHATIAN" | "GANGGUAN" | "BELUM_DIKONFIGURASI";

interface HealthCheckItem {
  id: string;
  label: string;
  status: HealthStatus;
  detail: string;
}

interface AnomalyItem {
  id: string;
  severity: "RENDAH" | "SEDANG" | "TINGGI";
  title: string;
  suggestion: string;
}

interface HealthResponse {
  checkedAt: string;
  checks: HealthCheckItem[];
  anomalies: AnomalyItem[];
  summary: {
    normal: number;
    attention: number;
    down: number;
    unconfigured: number;
    anomalyCount: number;
  };
}

function StatusBadge({ status }: { status: HealthStatus }) {
  if (status === "NORMAL") {
    return (
      <Badge variant="income" size="sm">
        <CheckCircle2 className="w-3 h-3 mr-1" /> Normal
      </Badge>
    );
  }
  if (status === "GANGGUAN") {
    return (
      <Badge variant="expense" size="sm">
        <XCircle className="w-3 h-3 mr-1" /> Gangguan
      </Badge>
    );
  }
  if (status === "PERLU_PERHATIAN") {
    return (
      <Badge variant="warning" size="sm">
        <AlertTriangle className="w-3 h-3 mr-1" /> Perlu perhatian
      </Badge>
    );
  }
  return (
    <Badge variant="neutral" size="sm">
      <Clock className="w-3 h-3 mr-1" /> Belum dikonfigurasi
    </Badge>
  );
}

export default function PusatKesehatanSistemPage() {
  const [data, setData] = React.useState<HealthResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [denied, setDenied] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const runCheck = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/sistem/kesehatan", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        setDenied(true);
        return;
      }
      const json = await res.json();
      if (!json.success) {
        setError(json.error || "Gagal menjalankan pemeriksaan kesehatan sistem.");
        return;
      }
      setData(json);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void runCheck();
  }, [runCheck]);

  if (denied) {
    return (
      <PermissionDenied
        title="AKSES DIBATASI"
        description="Pusat Kesehatan Sistem hanya dapat diakses oleh OWNER."
      />
    );
  }

  return (
    <PageFrame
      title="Pusat Kesehatan Sistem"
      description="Pantau status database, keamanan, integrasi, serta anomali keuangan yang perlu diperiksa."
      actions={
        <Button
          onClick={() => void runCheck()}
          isLoading={loading}
          className="!bg-[#43236B] hover:!bg-[#302047] !text-white"
          leftIcon={<RefreshCw className="w-4 h-4" />}
        >
          Jalankan Pemeriksaan
        </Button>
      }
    >
      {error && (
        <div className="p-3 rounded-xl border border-[#C74747]/30 bg-[#C74747]/10 text-sm text-[#C74747]">
          {error}
        </div>
      )}

      {data && (
        <div className="space-y-5">
          {/* Summary 2x2 on mobile, 4-col on desktop */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-[var(--text-muted)]">Normal</p>
                <p className="text-2xl font-bold text-[#16845B] tabular-nums mt-1">
                  {data.summary.normal}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-[var(--text-muted)]">Perlu Perhatian</p>
                <p className="text-2xl font-bold text-[#D99A28] tabular-nums mt-1">
                  {data.summary.attention}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-[var(--text-muted)]">Gangguan</p>
                <p className="text-2xl font-bold text-[#C74747] tabular-nums mt-1">
                  {data.summary.down}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-[var(--text-muted)]">Anomali / Pengingat</p>
                <p className="text-2xl font-bold text-[#43236B] dark:text-[#D8C8EC] tabular-nums mt-1">
                  {data.summary.anomalyCount}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Checks */}
          <Card elevated>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#43236B] dark:text-[#D8C8EC]" />
                Indikator Komponen Sistem
              </CardTitle>
              <CardDescription>Pemeriksaan terakhir: {data.checkedAt}</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--surface-border)] p-0">
              {data.checks.map((c) => (
                <div
                  key={c.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{c.label}</p>
                    <p className="text-xs text-[var(--text-muted)]">{c.detail}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Anomalies & Reminders */}
          <Card elevated>
            <CardHeader>
              <CardTitle>Indikasi Anomali &amp; Pengingat Keuangan</CardTitle>
              <CardDescription>
                Anomali adalah indikasi untuk diperiksa, bukan otomatis bukti kesalahan atau kecurangan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.anomalies.length === 0 ? (
                <p className="text-sm text-[#16845B] font-medium">
                  Tidak ada anomali atau pengingat aktif saat ini.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {data.anomalies.map((a) => (
                    <div
                      key={a.id}
                      className="p-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-subtle)]/60 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">{a.title}</p>
                        <Badge
                          variant={
                            a.severity === "TINGGI"
                              ? "expense"
                              : a.severity === "SEDANG"
                              ? "warning"
                              : "info"
                          }
                          size="sm"
                        >
                          {a.severity}
                        </Badge>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{a.suggestion}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PageFrame>
  );
}

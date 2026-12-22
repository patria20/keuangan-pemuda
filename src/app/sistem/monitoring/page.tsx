"use client";

import * as React from "react";
import { Activity, ShieldCheck, Server } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";

export default function MonitoringSistemPage() {
  const [data, setData] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/sistem?section=monitoring", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setData(json);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Monitoring Sistem, Sesi & Keamanan"
      description="Pemantauan runtime server, sesi aktif terotentikasi, header keamanan CSP, dan statistik audit."
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading || !data ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KPIScorecard
              title="Uptime Runtime Node.js"
              valueFormatted={`${data.monitoring.uptimeSeconds} dtk`}
              unit="WAKTU"
              period={data.monitoring.nodeEnv}
              comparisonLabel={`Memori RSS: ${data.monitoring.memoryUsedMb} MB`}
              tooltip="Durasi aktif proses server Next.js."
              icon={<Server className="w-4 h-4" />}
              accentColor="mint"
            />
            <KPIScorecard
              title="Sesi Login Aktif"
              valueFormatted={String(data.activeSessions.length)}
              unit="SESI"
              period="HttpOnly HMAC"
              comparisonLabel="Token bertanda tangan kriptografis"
              tooltip="Jumlah sesi pengguna yang sedang aktif terotentikasi."
              icon={<ShieldCheck className="w-4 h-4" />}
              accentColor="navy"
            />
            <KPIScorecard
              title="Total Jejak Audit"
              valueFormatted={String(data.monitoring.recentAuditCount)}
              unit="ENTRI"
              period="Append-Only"
              comparisonLabel="Seluruh aksi sensitif tercatat"
              tooltip="Jumlah catatan audit log yang tersedia di pusat audit."
              icon={<Activity className="w-4 h-4" />}
              accentColor="amber"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Kontrol Keamanan Defense-in-Depth Aktif</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                "Password Hashing: Node.js crypto.scrypt + timingSafeEqual",
                "Session Cookie: HttpOnly, SameSite=Lax, HMAC-SHA256 Signed",
                "Security Headers: CSP, X-Frame-Options: DENY, nosniff",
                "Rate Limiting: Brute-force lockout (5 percobaan / 5 menit)",
                "RBAC: 8 Peran eksplisit diverifikasi server-side pada setiap API",
                "Zero Hard Delete: Transaksi diposting hanya dikoreksi via Counter-Entry Reversal",
              ].map((item) => (
                <div key={item} className="p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--surface-border)] flex items-center justify-between">
                  <span>{item}</span>
                  <Badge variant="income" size="sm">AKTIF</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </PageFrame>
  );
}

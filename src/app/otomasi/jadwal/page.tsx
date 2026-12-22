"use client";

import * as React from "react";
import { Clock, Play } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { useApp } from "@/components/providers/AppProviders";

export default function JadwalLaporanPage() {
  const { showToast } = useApp();
  const [schedules, setSchedules] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/otomasi", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setSchedules(json.schedules || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat jadwal.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function triggerAction(action: string, id: string) {
    try {
      const res = await fetch("/api/otomasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", action === "RUN_SCHEDULE" ? "Laporan terjadwal berhasil dieksekusi." : "Status jadwal diperbarui.");
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal memproses jadwal.");
    }
  }

  return (
    <PageFrame
      title="Jadwal Laporan Otomatis"
      description="Konfigurasi pengiriman laporan keuangan harian, mingguan, dan paket audit bulanan."
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="space-y-4">
          {schedules.map((s) => (
            <Card key={s.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#19B99A]" />
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{s.name}</h3>
                  <Badge variant={s.isActive ? "income" : "neutral"} size="sm">
                    {s.isActive ? "AKTIF" : "NONAKTIF"}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Frekuensi: <strong>{s.frequency}</strong> • Kanal: <strong>{s.deliveryChannel}</strong> • Penerima: {s.recipientGroup}
                </p>
                {s.lastRunAt && (
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    Eksekusi terakhir: {s.lastRunAt.slice(0, 19).replace("T", " ")}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => triggerAction("TOGGLE_SCHEDULE", s.id)}>
                  {s.isActive ? "Nonaktifkan" : "Aktifkan"}
                </Button>
                <Button variant="primary" size="sm" onClick={() => triggerAction("RUN_SCHEDULE", s.id)} leftIcon={<Play className="w-3.5 h-3.5" />}>
                  Jalankan Sekarang
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageFrame>
  );
}

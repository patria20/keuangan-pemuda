"use client";

import * as React from "react";
import { History } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState, EmptyState } from "@/components/ui/EmptyState";

export default function RiwayatPerubahanPage() {
  const [changes, setChanges] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/riwayat-perubahan", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setChanges(json.changes || []);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="RIWAYAT PERUBAHAN DATA"
      description="Catatan nilai sebelum & sesudah koreksi, aktor, waktu perubahan, dan alasan wajib."
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-44 w-full" />
      ) : changes.length === 0 ? (
        <EmptyState
          title="Belum ada riwayat koreksi"
          description="Setiap pengeditan, reversal, atau penghapusan aman akan tercatat otomatis di sini."
          icon={<History className="w-6 h-6" />}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Log Perubahan &amp; Koreksi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {changes.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-xl border border-[var(--surface-border)] space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-[#43236B]">
                    {c.targetTable} • {c.targetId}
                  </span>
                  <Badge variant="warning" size="sm">
                    {c.changeType}
                  </Badge>
                </div>
                <p className="text-[var(--text-primary)]">
                  <strong>Alasan:</strong> {c.reason}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Oleh: {c.actorUserId} • {c.changedAt}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}

"use client";

import * as React from "react";
import { Bell, CheckCheck } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton, EmptyState } from "@/components/ui/EmptyState";
import { useApp } from "@/components/providers/AppProviders";

export default function NotifikasiPage() {
  const { showToast } = useApp();
  const [list, setList] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/otomasi/notifikasi?limit=100", { cache: "no-store" });
      const json = await res.json();
      if (json.success) setList(json.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function markAllRead() {
    await fetch("/api/otomasi/notifikasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "MARK_ALL_READ" }),
    });
    showToast("success", "Semua notifikasi ditandai sudah dibaca.");
    await load();
  }

  return (
    <PageFrame
      title="Pusat Notifikasi Otomatis"
      description="Peringatan transaksi besar, antrean persetujuan, batas anggaran, dan integritas dana terikat."
      actions={
        <Button variant="outline" size="sm" onClick={markAllRead} leftIcon={<CheckCheck className="w-4 h-4" />}>
          Tandai Semua Dibaca
        </Button>
      }
    >
      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : list.length === 0 ? (
        <EmptyState title="Tidak ada notifikasi" description="Semua kondisi operasional berjalan normal." />
      ) : (
        <div className="space-y-3">
          {list.map((n) => (
            <Card key={n.id} className={`p-4 flex items-start justify-between gap-4 ${n.isRead ? "opacity-75" : "border-[#19B99A]/40"}`}>
              <div className="flex items-start gap-3">
                <Bell className="w-4 h-4 text-[#19B99A] mt-0.5 flex-shrink-0" />
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-[var(--text-primary)]">{n.title}</span>
                    <Badge variant={n.severity === "HIGH" ? "expense" : n.severity === "MEDIUM" ? "warning" : "income"} size="sm">
                      {n.severity}
                    </Badge>
                    <Badge variant="neutral" size="sm">{n.category}</Badge>
                  </div>
                  <p className="text-[var(--text-secondary)]">{n.message}</p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)] flex-shrink-0">
                {n.createdAt.slice(0, 16).replace("T", " ")}
              </span>
            </Card>
          ))}
        </div>
      )}
    </PageFrame>
  );
}

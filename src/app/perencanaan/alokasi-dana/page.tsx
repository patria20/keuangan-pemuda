"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function AlokasiDanaPage() {
  const { showToast } = useApp();
  const [policies, setPolicies] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/perencanaan", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setPolicies(json.policies || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat alokasi dana.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSavePolicy(pol: any) {
    try {
      const res = await fetch("/api/perencanaan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_ALLOCATION", ...pol }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Kebijakan alokasi ${pol.fundName} disimpan.`);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal memperbarui alokasi.");
    }
  }

  return (
    <PageFrame
      title="Kebijakan Alokasi Dana Antar Pos"
      description="Atur target persentase dan alokasi nominal dana dari penerimaan gereja ke setiap pos pelayanan."
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {policies.map((p, idx) => (
            <Card key={p.id} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="info" size="sm">{p.fundId}</Badge>
                <span className="font-mono text-xs text-[#19B99A] font-bold">
                  Target: {formatPersentase(p.targetPercentage)}
                </span>
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">{p.fundName}</h3>
              <p className="text-xs text-[var(--text-muted)]">{p.purpose}</p>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--surface-border)] text-xs">
                <div>
                  <label className="block text-[var(--text-muted)] mb-1">Target Persentase (%)</label>
                  <input
                    type="number"
                    value={p.targetPercentage}
                    onChange={(e) => {
                      const next = [...policies];
                      next[idx] = { ...p, targetPercentage: Number(e.target.value) };
                      setPolicies(next);
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--text-muted)] mb-1">Nominal Alokasi (Rp)</label>
                  <input
                    type="number"
                    value={p.allocatedAmount}
                    onChange={(e) => {
                      const next = [...policies];
                      next[idx] = { ...p, allocatedAmount: Number(e.target.value) };
                      setPolicies(next);
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] tabular-nums"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-[var(--text-muted)]">
                  Saat ini: {formatRupiah(p.allocatedAmount)}
                </span>
                <Button variant="primary" size="sm" onClick={() => handleSavePolicy(p)}>
                  Simpan Alokasi
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageFrame>
  );
}

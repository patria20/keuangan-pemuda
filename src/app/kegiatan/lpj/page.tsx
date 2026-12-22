"use client";

import * as React from "react";
import { CheckCircle2, FileCheck2 } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function LpjKegiatanPage() {
  const { showToast } = useApp();
  const [programs, setPrograms] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [submitTarget, setSubmitTarget] = React.useState<any | null>(null);
  const [actualSpent, setActualSpent] = React.useState("");
  const [lpjSummary, setLpjSummary] = React.useState("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/kegiatan", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setPrograms(json.programs || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat LPJ.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmitLpj(e: React.FormEvent) {
    e.preventDefault();
    if (!submitTarget) return;
    try {
      const res = await fetch("/api/kegiatan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SUBMIT_LPJ",
          programId: submitTarget.id,
          actualSpent: Number(actualSpent || 0),
          lpjSummary,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `LPJ untuk ${submitTarget.name} berhasil diajukan.`);
      setSubmitTarget(null);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal mengajukan LPJ.");
    }
  }

  async function handleVerifyLpj(programId: string) {
    try {
      const res = await fetch("/api/kegiatan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "VERIFY_LPJ", programId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `LPJ ${json.data.name} berhasil diverifikasi.`);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal memverifikasi LPJ.");
    }
  }

  return (
    <PageFrame
      title="Pertanggungjawaban Kegiatan (LPJ Panitia)"
      description="Alur penyerahan laporan pertanggungjawaban belanja panitia kegiatan serta verifikasi oleh Bendahara/Majelis."
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="space-y-4">
          {programs.map((p) => (
            <Card key={p.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs text-[#19B99A] font-semibold">{p.code}</span>
                  <Badge
                    variant={
                      p.lpjStatus === "TERVERIFIKASI"
                        ? "income"
                        : p.lpjStatus === "DIAJUKAN"
                        ? "warning"
                        : "neutral"
                    }
                    size="sm"
                  >
                    LPJ: {p.lpjStatus}
                  </Badge>
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">{p.name}</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  PIC: {p.picName} • Anggaran: {formatRupiah(p.budgetApproved)} • Realisasi: {formatRupiah(p.actualSpent)}
                </p>
                {p.lpjSummary && (
                  <p className="text-xs bg-[var(--surface-subtle)] p-2.5 rounded-lg border border-[var(--surface-border)] mt-2">
                    {p.lpjSummary}
                  </p>
                )}
              </div>

              <div className="flex gap-2 flex-shrink-0">
                {p.lpjStatus === "BELUM_ADA" && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setSubmitTarget(p);
                      setActualSpent(String(p.actualSpent));
                      setLpjSummary("");
                    }}
                    leftIcon={<FileCheck2 className="w-4 h-4" />}
                  >
                    Ajukan LPJ
                  </Button>
                )}
                {p.lpjStatus === "DIAJUKAN" && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleVerifyLpj(p.id)}
                    leftIcon={<CheckCircle2 className="w-4 h-4" />}
                  >
                    Verifikasi LPJ
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title="Ajukan Pertanggungjawaban (LPJ)"
        description={submitTarget?.name}
      >
        <form onSubmit={handleSubmitLpj} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Total Realisasi Pengeluaran Aktual (Rp) *</label>
            <input
              type="number"
              required
              value={actualSpent}
              onChange={(e) => setActualSpent(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Ringkasan Pertanggungjawaban &amp; Sisa Kas *</label>
            <textarea
              rows={3}
              required
              value={lpjSummary}
              onChange={(e) => setLpjSummary(e.target.value)}
              placeholder="Jelaskan rincian penggunaan dana, kelengkapan nota fisik, dan pengembalian sisa dana..."
              className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setSubmitTarget(null)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Kirim LPJ</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

"use client";

import * as React from "react";
import { Plus, CheckCircle2 } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function KebutuhanKeuanganPage() {
  const { showToast } = useApp();
  const [needs, setNeeds] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    requesterDepartment: "MULTIMEDIA",
    title: "",
    neededByDate: "2027-02-01",
    estimatedAmount: "",
    urgency: "NORMAL",
    justification: "",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/perencanaan", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setNeeds(json.needs || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat kebutuhan.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/perencanaan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADD_NEED",
          ...form,
          estimatedAmount: Number(form.estimatedAmount || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", "Pengajuan kebutuhan komisi berhasil dikirim.");
      setModalOpen(false);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal mengirim pengajuan.");
    }
  }

  async function handleApproveNeed(id: string) {
    try {
      const res = await fetch("/api/perencanaan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_NEED_STATUS", id, status: "APPROVED_TO_BUDGET" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", "Kebutuhan disetujui masuk ke rencana anggaran.");
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Akses ditolak.");
    }
  }

  return (
    <PageFrame
      title="Pengajuan Kebutuhan Keuangan Komisi"
      description="Daftar usulan pengadaan sarana dan kebutuhan pelayanan dari berbagai komisi untuk evaluasi anggaran."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
          Ajukan Kebutuhan
        </Button>
      }
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="space-y-4">
          {needs.map((n) => (
            <Card key={n.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant={n.urgency === "CRITICAL" ? "expense" : "warning"} size="sm">{n.urgency}</Badge>
                  <Badge variant={n.status === "APPROVED_TO_BUDGET" ? "income" : "info"} size="sm">{n.status}</Badge>
                  <span className="text-xs font-mono text-[var(--text-muted)]">{n.requesterDepartment}</span>
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">{n.title}</h3>
                <p className="text-xs text-[var(--text-secondary)]">{n.justification}</p>
                <p className="text-[11px] text-[var(--text-muted)]">Dibutuhkan per: {n.neededByDate}</p>
              </div>
              <div className="flex flex-col sm:items-end gap-2">
                <p className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
                  {formatRupiah(n.estimatedAmount)}
                </p>
                {n.status !== "APPROVED_TO_BUDGET" && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleApproveNeed(n.id)}
                    leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  >
                    Masukkan ke Anggaran
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Ajukan Kebutuhan Keuangan Baru">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Judul Kebutuhan *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Komisi Pengaju</label>
              <input
                type="text"
                value={form.requesterDepartment}
                onChange={(e) => setForm({ ...form, requesterDepartment: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Estimasi Biaya (Rp) *</label>
              <input
                type="number"
                required
                value={form.estimatedAmount}
                onChange={(e) => setForm({ ...form, estimatedAmount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Justifikasi Pelayanan *</label>
            <textarea
              rows={2}
              required
              value={form.justification}
              onChange={(e) => setForm({ ...form, justification: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Kirim Pengajuan</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

"use client";

import * as React from "react";
import { Target, Plus, Users } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function PencarianDanaPage() {
  const { showToast } = useApp();
  const [campaigns, setCampaigns] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    title: "",
    fundId: "FND-BLD",
    targetAmount: "",
    deadline: "2027-06-30",
    description: "",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/keuangan", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setCampaigns(json.campaigns || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat pencarian dana.");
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
      const res = await fetch("/api/keuangan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_CAMPAIGN",
          ...form,
          targetAmount: Number(form.targetAmount || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Kampanye '${json.data.title}' berhasil dibuat.`);
      setModalOpen(false);
      setForm({ title: "", fundId: "FND-BLD", targetAmount: "", deadline: "2027-06-30", description: "" });
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal membuat kampanye.");
    }
  }

  return (
    <PageFrame
      title="Pencarian Dana & Penggalangan Khusus"
      description="Pantau target pengumpulan dana pembangunan, aksi sosial, dan proyek pelayanan gereja."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
          Buat Kampanye Baru
        </Button>
      }
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {campaigns.map((c) => {
            const pct = c.targetAmount > 0 ? Math.min(100, (c.collectedAmount / c.targetAmount) * 100) : 0;
            return (
              <Card key={c.id} elevated className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="info" size="sm">{c.fundId}</Badge>
                      <Badge variant={c.status === "TERCAPAI" ? "income" : "warning"} size="sm">{c.status}</Badge>
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] mt-2">{c.title}</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-1">{c.description}</p>
                  </div>
                  <Target className="w-5 h-5 text-[#19B99A] flex-shrink-0" />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#19B99A] tabular-nums">
                      Terkumpul: {formatRupiah(c.collectedAmount)}
                    </span>
                    <span className="font-mono font-bold tabular-nums">{formatPersentase(pct)}</span>
                  </div>
                  <div className="w-full h-2.5 bg-[var(--surface-border)] rounded-full overflow-hidden">
                    <div className="h-full bg-[#19B99A] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                    <span>Target: {formatRupiah(c.targetAmount)}</span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" /> {c.donorCount} penyumbang • Batas {c.deadline}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Buat Kampanye Pencarian Dana">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Judul Kampanye *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Pos Dana Tujuan</label>
              <select
                value={form.fundId}
                onChange={(e) => setForm({ ...form, fundId: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              >
                <option value="FND-BLD">Dana Pembangunan</option>
                <option value="FND-DIA">Dana Diakonia</option>
                <option value="FND-MIS">Dana Misi</option>
                <option value="FND-ACT">Dana Kegiatan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Target Dana (Rp) *</label>
              <input
                type="number"
                required
                value={form.targetAmount}
                onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Batas Waktu</label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Deskripsi</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Simpan Kampanye</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

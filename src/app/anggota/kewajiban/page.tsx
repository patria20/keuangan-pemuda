"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function KewajibanAnggotaPage() {
  const { showToast } = useApp();
  const [obligations, setObligations] = React.useState<any[]>([]);
  const [members, setMembers] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    memberId: "",
    title: "",
    obligationType: "IKRAR_PEMBANGUNAN",
    targetAmount: "",
    dueDate: "2027-06-30",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/anggota", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setObligations(json.obligations || []);
      setMembers(json.members || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat kewajiban.");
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
      const res = await fetch("/api/anggota", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_OBLIGATION",
          ...form,
          targetAmount: Number(form.targetAmount || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", "Komitmen kewajiban anggota berhasil ditambahkan.");
      setModalOpen(false);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal menyimpan.");
    }
  }

  return (
    <PageFrame
      title="Kewajiban & Komitmen Janji Iman Anggota"
      description="Pelacakan janji iman pembangunan, iuran tahunan, dan komitmen dana sosial anggota jemaat."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
          Tambah Komitmen Anggota
        </Button>
      }
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {obligations.map((ob) => {
            const pct = ob.targetAmount > 0 ? Math.min(100, (ob.paidAmount / ob.targetAmount) * 100) : 0;
            return (
              <Card key={ob.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant={ob.status === "LUNAS" ? "income" : ob.status === "SEBAGIAN" ? "warning" : "neutral"} size="sm">
                      {ob.status}
                    </Badge>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] mt-1.5">{ob.title}</h3>
                    <p className="text-xs text-[var(--text-muted)]">Anggota: {ob.memberName} • Jatuh Tempo: {ob.dueDate}</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="tabular-nums">Terbayar: <strong>{formatRupiah(ob.paidAmount)}</strong></span>
                    <span className="font-mono font-bold">{formatPersentase(pct)}</span>
                  </div>
                  <div className="w-full h-2 bg-[var(--surface-border)] rounded-full overflow-hidden">
                    <div className="h-full bg-[#19B99A] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] text-right">
                    Target Komitmen: {formatRupiah(ob.targetAmount)}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Komitmen Anggota">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Anggota *</label>
            <select
              required
              value={form.memberId}
              onChange={(e) => setForm({ ...form, memberId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            >
              <option value="">-- Pilih Anggota --</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Judul Komitmen *</label>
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
              <label className="block font-semibold mb-1">Nominal Target (Rp) *</label>
              <input
                type="number"
                required
                value={form.targetAmount}
                onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Batas Waktu</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Simpan</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

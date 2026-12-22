"use client";

import * as React from "react";
import { Calendar, Plus } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function RencanaPengeluaranPage() {
  const { showToast } = useApp();
  const [plans, setPlans] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    title: "",
    dueDate: new Date().toISOString().slice(0, 10),
    fundId: "FND-GEN",
    estimatedAmount: "",
    priority: "MEDIUM",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/perencanaan", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setPlans(json.expensePlans || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat rencana pengeluaran.");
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
          action: "ADD_EXPENSE_PLAN",
          ...form,
          estimatedAmount: Number(form.estimatedAmount || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", "Rencana pengeluaran terjadwal berhasil ditambahkan.");
      setModalOpen(false);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal menyimpan.");
    }
  }

  return (
    <PageFrame
      title="Rencana Pengeluaran & Perencanaan Arus Kas"
      description="Jadwal komitmen pengeluaran mendatang untuk memastikan kecukupan likuiditas kas sebelum tanggal jatuh tempo."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
          Tambah Rencana Pengeluaran
        </Button>
      }
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Jatuh Tempo</th>
                  <th className="text-left px-4 py-2.5">Rencana Pengeluaran</th>
                  <th className="text-left px-4 py-2.5">Pos Dana &amp; Prioritas</th>
                  <th className="text-right px-4 py-2.5">Estimasi Nominal</th>
                  <th className="text-center px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {plans.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-mono flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#19B99A]" /> {p.dueDate}
                    </td>
                    <td className="px-4 py-2.5 font-semibold">{p.title}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant="info" size="sm">{p.fundId}</Badge>{" "}
                      <Badge variant={p.priority === "HIGH" ? "expense" : "warning"} size="sm">{p.priority}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums">
                      {formatRupiah(p.estimatedAmount)}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <Badge variant="neutral" size="sm">{p.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Jadwal Rencana Pengeluaran">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Judul Kebutuhan Pengeluaran *</label>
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
              <label className="block font-semibold mb-1">Tanggal Target</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Estimasi Nominal (Rp) *</label>
              <input
                type="number"
                required
                value={form.estimatedAmount}
                onChange={(e) => setForm({ ...form, estimatedAmount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Simpan Jadwal</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

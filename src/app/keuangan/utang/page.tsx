"use client";

import * as React from "react";
import { Plus, Receipt, CheckCircle2 } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState, EmptyState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function UtangPage() {
  const { showToast } = useApp();
  const [summary, setSummary] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);

  const [form, setForm] = React.useState({
    creditorName: "",
    reason: "",
    totalAmount: "",
    debtDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date().toISOString().slice(0, 10),
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/utang", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setSummary(json.summary);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat data utang.");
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
      const res = await fetch("/api/utang", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          totalAmount: Number(form.totalAmount || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", "Catatan utang berhasil ditambahkan.");
      setModalOpen(false);
      setForm({
        creditorName: "",
        reason: "",
        totalAmount: "",
        debtDate: new Date().toISOString().slice(0, 10),
        dueDate: new Date().toISOString().slice(0, 10),
      });
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal menyimpan utang.");
    }
  }

  return (
    <PageFrame
      title="Modul Utang & Kewajiban Pemuda GMIM"
      description="Catat kreditur, alasan, jatuh tempo, cicilan bertahap, dan sisa kewajiban."
      actions={
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setModalOpen(true)}
        >
          Catat Utang Baru
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPIScorecard
          title="Total Utang Awal"
          valueFormatted={formatRupiah(summary?.totalOriginalDebt || 0)}
          period="Akumulasi"
          comparisonLabel={`${summary?.totalCount || 0} catatan`}
          tooltip="Total kewajiban yang pernah dicatat."
          icon={<Receipt className="w-4 h-4" />}
          accentColor="navy"
        />
        <KPIScorecard
          title="Total Sudah Dibayar"
          valueFormatted={formatRupiah(summary?.totalPaid || 0)}
          period="Cicilan / Pelunasan"
          comparisonLabel="Terkonfirmasi"
          tooltip="Total cicilan yang sudah dibayarkan."
          icon={<CheckCircle2 className="w-4 h-4" />}
          accentColor="mint"
        />
        <KPIScorecard
          title="Sisa Kewajiban"
          valueFormatted={formatRupiah(summary?.totalRemaining || 0)}
          period="Harus Dilunasi"
          comparisonLabel={`${summary?.unpaidCount || 0} belum lunas`}
          tooltip="Sisa utang berjalan."
          icon={<Receipt className="w-4 h-4" />}
          accentColor="rose"
        />
      </div>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-44 w-full" />
      ) : !summary?.items?.length ? (
        <EmptyState
          title="Tidak ada utang tercatat"
          description="Belum ada kewajiban utang yang dicatat."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Utang &amp; Cicilan</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--surface-border)] text-[var(--text-muted)]">
                  <th className="text-left py-2.5 px-3">Kreditur</th>
                  <th className="text-left py-2.5 px-3">Alasan</th>
                  <th className="text-left py-2.5 px-3">Jatuh Tempo</th>
                  <th className="text-right py-2.5 px-3">Nominal</th>
                  <th className="text-right py-2.5 px-3">Sisa</th>
                  <th className="text-center py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {summary.items.map((d: any) => (
                  <tr key={d.id}>
                    <td className="py-2.5 px-3 font-semibold">{d.creditorName}</td>
                    <td className="py-2.5 px-3">{d.reason}</td>
                    <td className="py-2.5 px-3">{d.dueDate}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {formatRupiah(d.totalAmount)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-[#E11D48]">
                      {formatRupiah(d.remainingAmount)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <Badge variant={d.status === "LUNAS" ? "income" : "warning"} size="sm">
                        {d.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Utang Baru"
      >
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Nama Kreditur</label>
            <input
              type="text"
              value={form.creditorName}
              onChange={(e) => setForm({ ...form, creditorName: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Alasan / Keperluan</label>
            <input
              type="text"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Nominal (Rp)</label>
            <input
              type="number"
              min="1"
              value={form.totalAmount}
              onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Tanggal Utang</label>
              <input
                type="date"
                value={form.debtDate}
                onChange={(e) => setForm({ ...form, debtDate: e.target.value })}
                required
                className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Jatuh Tempo</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                required
                className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary">
              Simpan Utang
            </Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

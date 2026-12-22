"use client";

import * as React from "react";
import { PiggyBank, Plus, CheckCircle2 } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function AnggaranTahunanPage() {
  const { showToast } = useApp();
  const [budgets, setBudgets] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [funds, setFunds] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    period: "2026",
    categoryId: "CAT-HON",
    fundId: "FND-GEN",
    department: "IBADAH",
    plannedAmount: "",
    notes: "",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/perencanaan", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setBudgets(json.budgets || []);
      setCategories(json.categories || []);
      setFunds(json.funds || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat anggaran.");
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
          action: "CREATE_BUDGET",
          ...form,
          plannedAmount: Number(form.plannedAmount || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Usulan anggaran '${json.data.categoryName}' ditambahkan.`);
      setModalOpen(false);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal membuat anggaran.");
    }
  }

  async function handleApprove(budgetId: string) {
    try {
      const res = await fetch("/api/perencanaan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE_BUDGET", budgetId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Anggaran ${json.data.categoryName} resmi disahkan.`);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Akses pengesahan ditolak.");
    }
  }

  const totalApproved = budgets.reduce((s, b) => s + b.approvedAmount, 0);
  const totalActual = budgets.reduce((s, b) => s + b.actualAmount, 0);

  return (
    <PageFrame
      title="Anggaran Tahunan & Pengesahan Pagu"
      description="Perencanaan pagu anggaran tahunan per mata anggaran, departemen, dan pemantauan serapan aktual dari buku besar."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
          Usulkan Mata Anggaran
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPIScorecard
          isHero
          title="Total Plafon Anggaran 2026"
          valueFormatted={formatRupiah(totalApproved)}
          period="Tahun Buku 2026"
          comparisonLabel={`${budgets.length} mata anggaran`}
          tooltip="Akumulasi plafon anggaran yang diusulkan dan disetujui."
          icon={<PiggyBank className="w-5 h-5" />}
          accentColor="mint"
        />
        <KPIScorecard
          title="Realisasi Belanja Aktual"
          valueFormatted={formatRupiah(totalActual)}
          period="Terposting"
          comparisonLabel={totalApproved > 0 ? `${formatPersentase((totalActual / totalApproved) * 100)} terserap` : "-"}
          tooltip="Total realisasi belanja yang tercatat pada transaksi disetujui."
          icon={<PiggyBank className="w-4 h-4" />}
          accentColor="amber"
        />
        <KPIScorecard
          title="Sisa Pagu Tersedia"
          valueFormatted={formatRupiah(totalApproved - totalActual)}
          period="Saldo Anggaran"
          comparisonLabel="Plafon dikurangi realisasi"
          tooltip="Sisa plafon anggaran yang masih tersedia."
          icon={<PiggyBank className="w-4 h-4" />}
          accentColor="navy"
        />
      </div>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Mata Anggaran &amp; Realisasi</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Mata Anggaran &amp; Departemen</th>
                  <th className="text-left px-4 py-2.5">Pos Dana</th>
                  <th className="text-right px-4 py-2.5">Plafon</th>
                  <th className="text-right px-4 py-2.5">Realisasi</th>
                  <th className="text-right px-4 py-2.5">Sisa</th>
                  <th className="text-center px-4 py-2.5">Status / Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {budgets.map((b) => (
                  <tr key={b.id} className="hover:bg-[var(--surface-hover)]">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[var(--text-primary)]">{b.categoryName}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{b.department} • {b.notes}</p>
                    </td>
                    <td className="px-4 py-2.5"><Badge variant="info" size="sm">{b.fundId}</Badge></td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(b.approvedAmount)}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(b.actualAmount)}</td>
                    <td className={`px-4 py-2.5 text-right font-mono font-bold tabular-nums ${b.remainingAmount >= 0 ? "text-[#19B99A]" : "text-[#F15B78]"}`}>
                      {formatRupiah(b.remainingAmount)}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      {b.status === "PROPOSED" ? (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleApprove(b.id)}
                          leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        >
                          Sahkan
                        </Button>
                      ) : (
                        <Badge variant="income" size="sm">{b.status}</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Usulkan Mata Anggaran Baru">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Kategori Belanja *</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Pos Dana *</label>
              <select
                value={form.fundId}
                onChange={(e) => setForm({ ...form, fundId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              >
                {funds.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Departemen / Komisi</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Nominal Usulan (Rp) *</label>
              <input
                type="number"
                required
                value={form.plannedAmount}
                onChange={(e) => setForm({ ...form, plannedAmount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Catatan Perencanaan</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Simpan Usulan</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

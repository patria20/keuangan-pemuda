"use client";

import * as React from "react";
import { CalendarCheck, Plus } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function DaftarKegiatanPage() {
  const { showToast } = useApp();
  const [programs, setPrograms] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    commission: "PANITIA PELAYANAN",
    picName: "",
    fundId: "FND-ACT",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    budgetPlanned: "",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/kegiatan", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setPrograms(json.programs || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat daftar kegiatan.");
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
      const res = await fetch("/api/kegiatan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_PROGRAM",
          ...form,
          budgetPlanned: Number(form.budgetPlanned || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Kegiatan '${json.data.name}' berhasil didaftarkan.`);
      setModalOpen(false);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal membuat kegiatan.");
    }
  }

  const totalBudget = programs.reduce((s, p) => s + p.budgetApproved, 0);
  const totalSpent = programs.reduce((s, p) => s + p.actualSpent, 0);

  return (
    <PageFrame
      title="Daftar Kegiatan & Program Pelayanan Gereja"
      description="Manajemen program kerja komisi, kepanitiaan, alokasi dana kegiatan, dan status pertanggungjawaban (LPJ)."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
          Tambah Kegiatan Baru
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPIScorecard
          title="Total Program Terdaftar"
          valueFormatted={String(programs.length)}
          unit="PROGRAM"
          period="Tahun 2026"
          comparisonLabel={`${programs.filter((p) => p.status === "ACTIVE").length} sedang berjalan`}
          tooltip="Jumlah seluruh program kegiatan pelayanan yang terdaftar."
          icon={<CalendarCheck className="w-4 h-4" />}
          accentColor="navy"
        />
        <KPIScorecard
          title="Total Anggaran Kegiatan"
          valueFormatted={formatRupiah(totalBudget)}
          period="Plafon Disetujui"
          comparisonLabel="Lintas komisi & kepanitiaan"
          tooltip="Akumulasi anggaran kegiatan yang disetujui."
          icon={<CalendarCheck className="w-4 h-4" />}
          accentColor="amber"
        />
        <KPIScorecard
          title="Total Realisasi Belanja"
          valueFormatted={formatRupiah(totalSpent)}
          period="Aktual"
          comparisonLabel={totalBudget > 0 ? `${formatPersentase((totalSpent / totalBudget) * 100)} terserap` : "-"}
          tooltip="Total realisasi pengeluaran seluruh kegiatan."
          icon={<CalendarCheck className="w-4 h-4" />}
          accentColor="mint"
        />
      </div>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {programs.map((p) => {
            const pct = p.budgetApproved > 0 ? Math.min(100, (p.actualSpent / p.budgetApproved) * 100) : 0;
            return (
              <Card key={p.id} elevated className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#19B99A]">{p.code}</span>
                      <Badge variant={p.status === "ACTIVE" ? "info" : "income"} size="sm">{p.status}</Badge>
                      <Badge variant={p.lpjStatus === "TERVERIFIKASI" ? "income" : p.lpjStatus === "DIAJUKAN" ? "warning" : "neutral"} size="sm">
                        LPJ: {p.lpjStatus}
                      </Badge>
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] mt-1.5">{p.name}</h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {p.commission} • Ketua/PIC: {p.picName} • {p.startDate} s.d. {p.endDate}
                    </p>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="tabular-nums">Realisasi: <strong>{formatRupiah(p.actualSpent)}</strong></span>
                    <span className="font-mono font-bold">{formatPersentase(pct)}</span>
                  </div>
                  <div className="w-full h-2 bg-[var(--surface-border)] rounded-full overflow-hidden">
                    <div className="h-full bg-[#19B99A] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] text-right">
                    Anggaran Disetujui: {formatRupiah(p.budgetApproved)} ({p.fundId})
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Daftarkan Kegiatan / Program Baru">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Nama Kegiatan *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Komisi / Panitia</label>
              <input
                type="text"
                value={form.commission}
                onChange={(e) => setForm({ ...form, commission: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Penanggung Jawab (PIC) *</label>
              <input
                type="text"
                required
                value={form.picName}
                onChange={(e) => setForm({ ...form, picName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Tanggal Mulai</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Tanggal Selesai</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Plafon Anggaran (Rp) *</label>
            <input
              type="number"
              required
              value={form.budgetPlanned}
              onChange={(e) => setForm({ ...form, budgetPlanned: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Simpan Kegiatan</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

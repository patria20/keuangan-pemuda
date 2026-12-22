"use client";

import * as React from "react";
import { ShieldAlert, Plus, Lock } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function DanaTerikatPage() {
  const { showToast } = useApp();
  const [funds, setFunds] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    type: "RESTRICTED_TEMPORARY",
    openingBalance: "",
    targetAmount: "",
    description: "",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/keuangan", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      setFunds(data.funds || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat pos dana.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const restricted = funds.filter((f) => f.type !== "UNRESTRICTED");
  const totalRestricted = restricted.reduce((s, f) => s + f.currentBalance, 0);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/keuangan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_FUND",
          name: form.name,
          type: form.type,
          openingBalance: Number(form.openingBalance || 0),
          targetAmount: form.targetAmount ? Number(form.targetAmount) : undefined,
          description: form.description,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Pos dana terikat '${json.data.name}' berhasil dibuat.`);
      setModalOpen(false);
      setForm({ name: "", type: "RESTRICTED_TEMPORARY", openingBalance: "", targetAmount: "", description: "" });
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal membuat pos dana.");
    }
  }

  return (
    <PageFrame
      title="Pengelolaan Dana Terikat & Titipan (Restricted Funds)"
      description="Isolasi ketat Dana Pembangunan, Diakonia, Misi, Kegiatan, dan Titipan Jemaat agar tidak terpakai untuk beban rutin."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
          Tambah Pos Dana Terikat
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPIScorecard
          isHero
          title="Total Dana Terikat & Titipan"
          valueFormatted={formatRupiah(totalRestricted)}
          period="Kewajiban Peruntukan"
          comparisonLabel={`${restricted.length} pos dana terisolasi`}
          tooltip="Dana terikat hanya dapat dibelanjakan sesuai amanat penyumbang / keputusan majelis."
          icon={<Lock className="w-5 h-5" />}
          accentColor="amber"
        />
        <KPIScorecard
          title="Proteksi Saldo Negatif"
          valueFormatted={restricted.some((f) => f.currentBalance < 0) ? "ADA PELANGGARAN" : "TERJAGA 100%"}
          unit="INVARIAN"
          period="Real-Time"
          comparisonLabel="Divalidasi sebelum posting pengeluaran"
          tooltip="Sistem memblokir pengeluaran apabila saldo pos dana terikat tidak mencukupi."
          icon={<ShieldAlert className="w-4 h-4" />}
          accentColor="mint"
        />
        <KPIScorecard
          title="Pos Terbesar"
          valueFormatted={formatRupiah(Math.max(0, ...restricted.map((f) => f.currentBalance)))}
          period="Saldo Terikat"
          comparisonLabel={restricted[0]?.name || "-"}
          tooltip="Pos dana terikat dengan saldo terbesar saat ini."
          icon={<ShieldAlert className="w-4 h-4" />}
          accentColor="navy"
        />
      </div>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {restricted.map((f) => {
            const pct = f.targetAmount ? Math.min(100, (f.currentBalance / f.targetAmount) * 100) : null;
            return (
              <Card key={f.id} elevated className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#19B99A] font-semibold">{f.id}</span>
                      <Badge variant={f.type === "RESTRICTED_PERMANENT" ? "info" : "warning"} size="sm">
                        {f.type === "RESTRICTED_PERMANENT" ? "TERIKAT PERMANEN" : "TERIKAT SEMENTARA"}
                      </Badge>
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] mt-1">{f.name}</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{f.description}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--surface-border)] flex justify-between items-end">
                  <div>
                    <span className="text-[11px] text-[var(--text-muted)]">Saldo Tersedia</span>
                    <p className="text-xl font-bold text-[var(--text-primary)] tabular-nums">
                      {formatRupiah(f.currentBalance)}
                    </p>
                  </div>
                  <div className="text-right text-xs text-[var(--text-muted)]">
                    Dikomitmenkan: <span className="font-semibold tabular-nums">{formatRupiah(f.allocatedAmount)}</span>
                  </div>
                </div>

                {pct !== null && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                      <span>Progres Target: {formatRupiah(f.targetAmount)}</span>
                      <span className="font-mono font-semibold">{formatPersentase(pct)}</span>
                    </div>
                    <div className="w-full h-2 bg-[var(--surface-border)] rounded-full overflow-hidden">
                      <div className="h-full bg-[#19B99A] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Buat Pos Dana Terikat Baru">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Nama Pos Dana *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Dana Beasiswa Pendidikan Anak Jemaat"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Jenis Pembatasan</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              >
                <option value="RESTRICTED_TEMPORARY">Terikat Sementara</option>
                <option value="RESTRICTED_PERMANENT">Terikat Permanen</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Target Pengumpulan (Rp)</label>
              <input
                type="number"
                value={form.targetAmount}
                onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Deskripsi Peruntukan</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Simpan Pos Dana</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

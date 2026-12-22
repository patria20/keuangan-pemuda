"use client";

import * as React from "react";
import { HeartHandshake, Plus, CheckCircle2, Clock } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState, EmptyState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function PersembahanPage() {
  const { showToast } = useApp();
  const [report, setReport] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);

  const [form, setForm] = React.useState({
    serviceDate: new Date().toISOString().slice(0, 10),
    location: "",
    serviceType: "Ibadah Pemuda Minggu",
    amount: "",
    recipient: "Bendahara Jemaat GMIM",
    receiptUrl: "",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/persembahan", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setReport(json.report);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat laporan persembahan.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/persembahan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", "Persembahan ibadah berhasil dicatat terpisah dari kas pemuda.");
      setModalOpen(false);
      setForm({
        serviceDate: new Date().toISOString().slice(0, 10),
        location: "",
        serviceType: "Ibadah Pemuda Minggu",
        amount: "",
        recipient: "Bendahara Jemaat GMIM",
        receiptUrl: "",
      });
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal menyimpan persembahan.");
    }
  }

  async function handleMarkHandedOver(id: string) {
    try {
      const res = await fetch("/api/persembahan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_HANDOVER",
          id,
          handoverStatus: "DISERAHKAN",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", "Status penyerahan persembahan diperbarui.");
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal memperbarui status.");
    }
  }

  return (
    <PageFrame
      title="Modul Persembahan Ibadah (Terpisah dari Kas Pemuda)"
      description="Pencatatan terpisah persembahan ibadah pemuda untuk transparansi penyerahan ke kas jemaat/pusat."
      actions={
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setModalOpen(true)}
        >
          Catat Persembahan Ibadah
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPIScorecard
          isHero
          title="Total Persembahan Terkumpul"
          valueFormatted={formatRupiah(report?.totalCollected || 0)}
          period="Entitas Terpisah"
          comparisonLabel="Tidak masuk saldo kas pemuda"
          tooltip="Seluruh persembahan dicatat terpisah dan wajib diserahkan kepada penerima."
          icon={<HeartHandshake className="w-5 h-5" />}
          accentColor="mint"
        />
        <KPIScorecard
          title="Sudah Diserahkan"
          valueFormatted={formatRupiah(report?.totalHandedOver || 0)}
          period="Status Selesai"
          comparisonLabel="Telah diterima kas jemaat"
          tooltip="Total persembahan dengan status DISERAHKAN / TERVERIFIKASI."
          icon={<CheckCircle2 className="w-4 h-4" />}
          accentColor="mint"
        />
        <KPIScorecard
          title="Menunggu Penyerahan"
          valueFormatted={formatRupiah(report?.totalPendingHandover || 0)}
          period="Belum Diserahkan"
          comparisonLabel={`${report?.pendingItems?.length || 0} catatan`}
          tooltip="Persembahan yang perlu segera diserahkan ke penerima."
          icon={<Clock className="w-4 h-4" />}
          accentColor="amber"
        />
      </div>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : !report?.items?.length ? (
        <EmptyState
          title="Belum ada catatan persembahan"
          description="Klik tombol 'Catat Persembahan Ibadah' untuk mencatat persembahan secara terpisah."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Persembahan Ibadah</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--surface-border)] text-[var(--text-muted)]">
                  <th className="text-left py-2.5 px-3">Tanggal</th>
                  <th className="text-left py-2.5 px-3">Lokasi &amp; Jenis Ibadah</th>
                  <th className="text-left py-2.5 px-3">Penerima &amp; Pencatat</th>
                  <th className="text-right py-2.5 px-3">Nominal</th>
                  <th className="text-center py-2.5 px-3">Status</th>
                  <th className="text-center py-2.5 px-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {report.items.map((item: any) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-3 whitespace-nowrap">{item.serviceDate}</td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-[var(--text-primary)]">{item.serviceType}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{item.location}</p>
                    </td>
                    <td className="py-2.5 px-3">
                      <p>{item.recipient}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">Pencatat: {item.recordedBy}</p>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                      {formatRupiah(item.amount)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <Badge
                        variant={item.handoverStatus === "BELUM_DISERAHKAN" ? "warning" : "income"}
                        size="sm"
                      >
                        {item.handoverStatus}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {item.handoverStatus === "BELUM_DISERAHKAN" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleMarkHandedOver(item.id)}
                        >
                          Tandai Diserahkan
                        </Button>
                      )}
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
        title="Catat Persembahan Ibadah"
        description="Persembahan dicatat terpisah dan tidak menambah saldo kas pemuda."
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Tanggal Ibadah</label>
            <input
              type="date"
              value={form.serviceDate}
              onChange={(e) => setForm({ ...form, serviceDate: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Lokasi Ibadah</label>
            <input
              type="text"
              placeholder="Contoh: Kolom 3 / Gedung Gereja"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Jenis Ibadah</label>
            <input
              type="text"
              value={form.serviceType}
              onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Nominal Persembahan (Rp)</label>
            <input
              type="number"
              min="1"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Penerima</label>
            <input
              type="text"
              value={form.recipient}
              onChange={(e) => setForm({ ...form, recipient: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary">
              Simpan Catatan
            </Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

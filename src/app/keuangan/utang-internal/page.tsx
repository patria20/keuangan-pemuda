"use client";

import * as React from "react";
import { Lock, Plus, ShieldAlert } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState, EmptyState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function UtangInternalOwnerPage() {
  const { showToast } = useApp();
  const [summary, setSummary] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);

  const [form, setForm] = React.useState({
    borrowerName: "",
    amount: "",
    loanDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date().toISOString().slice(0, 10),
    purpose: "",
    cashBankId: "CB-CASH-01",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/utang-internal", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setSummary(json.summary);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Akses ditolak.");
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
      const res = await fetch("/api/utang-internal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", "Pinjaman internal rahasia berhasil dicatat.");
      setModalOpen(false);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal mencatat pinjaman.");
    }
  }

  return (
    <PageFrame
      title="UTANG INTERNAL OWNER — RAHASIA"
      description="Modul khusus OWNER. Tidak pernah tampil di portal anggota, laporan publik, maupun Google Sheets anggota."
      actions={
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setModalOpen(true)}
        >
          Catat Pinjaman Internal
        </Button>
      }
    >
      <div className="rounded-xl border border-[#43236B]/25 bg-[#43236B]/5 p-3.5 flex items-center gap-2.5 text-xs text-[#43236B]">
        <Lock className="w-4 h-4 flex-shrink-0" />
        <span>
          <strong>Akses Terbatas OWNER:</strong> Pengembalian pinjaman dicatat sebagai pemulihan saldo kas, bukan pemasukan operasional baru.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPIScorecard
          title="Total Dipinjamkan"
          valueFormatted={formatRupiah(summary?.totalLoaned || 0)}
          period="Rahasia OWNER"
          comparisonLabel="Dari kas organisasi"
          tooltip="Total pinjaman internal yang dicatat."
          icon={<ShieldAlert className="w-4 h-4" />}
          accentColor="navy"
        />
        <KPIScorecard
          title="Sudah Dikembalikan"
          valueFormatted={formatRupiah(summary?.totalRepaid || 0)}
          period="Pemulihan Kas"
          comparisonLabel="Bukan pendapatan"
          tooltip="Total pengembalian ke kas."
          icon={<ShieldAlert className="w-4 h-4" />}
          accentColor="mint"
        />
        <KPIScorecard
          title="Sisa Pinjaman Internal"
          valueFormatted={formatRupiah(summary?.totalRemaining || 0)}
          period="Belum Lunas"
          comparisonLabel={`${summary?.unpaidCount || 0} catatan aktif`}
          tooltip="Sisa kewajiban pengembalian."
          icon={<Lock className="w-4 h-4" />}
          accentColor="rose"
        />
      </div>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-44 w-full" />
      ) : !summary?.items?.length ? (
        <EmptyState
          title="Belum ada catatan pinjaman internal"
          description="Seluruh catatan di sini bersifat rahasia dan hanya dapat diakses oleh OWNER."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Pinjaman Internal Rahasia</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--surface-border)] text-[var(--text-muted)]">
                  <th className="text-left py-2.5 px-3">Peminjam</th>
                  <th className="text-left py-2.5 px-3">Tujuan</th>
                  <th className="text-left py-2.5 px-3">Jatuh Tempo</th>
                  <th className="text-right py-2.5 px-3">Nominal</th>
                  <th className="text-right py-2.5 px-3">Sisa</th>
                  <th className="text-center py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {summary.items.map((item: any) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-3 font-semibold">{item.borrowerName}</td>
                    <td className="py-2.5 px-3">{item.purpose}</td>
                    <td className="py-2.5 px-3">{item.dueDate}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {formatRupiah(item.amount)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#DC2626] tabular-nums">
                      {formatRupiah(item.remainingAmount)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <Badge variant={item.status === "LUNAS" ? "income" : "warning"} size="sm">
                        {item.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Catat Pinjaman Internal (Rahasia)">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Nama Peminjam</label>
            <input
              type="text"
              value={form.borrowerName}
              onChange={(e) => setForm({ ...form, borrowerName: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Tujuan Penggunaan</label>
            <input
              type="text"
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Nominal (Rp)</label>
            <input
              type="number"
              min="1"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
              className="w-full h-9 px-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Tanggal Pinjam</label>
              <input
                type="date"
                value={form.loanDate}
                onChange={(e) => setForm({ ...form, loanDate: e.target.value })}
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
              Simpan Rahasia
            </Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

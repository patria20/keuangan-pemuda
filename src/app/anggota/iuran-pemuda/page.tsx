"use client";

import * as React from "react";
import { Users, CheckCircle2 } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function IuranPemudaPage() {
  const { showToast } = useApp();
  const [members, setMembers] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    memberId: "",
    amount: "50000",
    cashBankId: "CB-CASH-01",
    description: "Iuran Bulanan Komisi Pemuda",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/anggota", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setMembers(json.members || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat iuran pemuda.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handlePayDues(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/anggota", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "PAY_DUES",
          ...form,
          amount: Number(form.amount || 0),
          txDate: new Date().toISOString().slice(0, 10),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Iuran pemuda ${json.data.txId} dicatat ke Akun 2103.`);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal mencatat iuran.");
    }
  }

  const youthMembers = members.filter((m) => m.commission === "PEMUDA" || m.duesBalance > 0);

  return (
    <PageFrame
      title="Iuran Pemuda & Komisi Kategorial (Akun 2103)"
      description="Pencatatan iuran anggota pemuda/komisi yang dititipkan pada kas gereja (Akun 2103 Titipan Komisi)."
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card elevated className="p-5 space-y-4">
            <CardTitle>Catat Pembayaran Iuran</CardTitle>
            <form onSubmit={handlePayDues} className="space-y-3 text-xs">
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
                    <option key={m.id} value={m.id}>{m.fullName} ({m.commission})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Nominal Iuran (Rp)</label>
                <input
                  type="number"
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Keterangan</label>
                <input
                  type="text"
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                />
              </div>
              <Button type="submit" variant="primary" size="md" className="w-full" leftIcon={<CheckCircle2 className="w-4 h-4" />}>
                Simpan Iuran Pemuda
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#19B99A]" />
                <CardTitle>Daftar Anggota Pemuda &amp; Akumulasi Iuran</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                    <th className="text-left px-4 py-2.5">Nama Anggota</th>
                    <th className="text-left px-4 py-2.5">Komisi</th>
                    <th className="text-left px-4 py-2.5">Wilayah</th>
                    <th className="text-right px-4 py-2.5">Akumulasi Iuran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {youthMembers.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-2.5 font-semibold">{m.fullName}</td>
                      <td className="px-4 py-2.5"><Badge variant="info" size="sm">{m.commission}</Badge></td>
                      <td className="px-4 py-2.5 text-[var(--text-muted)]">{m.wilayah}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-[#19B99A] tabular-nums">
                        {formatRupiah(m.duesBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </PageFrame>
  );
}

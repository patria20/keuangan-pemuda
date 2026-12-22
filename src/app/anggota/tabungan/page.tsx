"use client";

import * as React from "react";
import { PiggyBank, ArrowDownCircle, ArrowUpCircle, ShieldAlert } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function TabunganAnggotaPage() {
  const { showToast } = useApp();
  const [members, setMembers] = React.useState<any[]>([]);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const [form, setForm] = React.useState({
    memberId: "",
    direction: "DEPOSIT" as "DEPOSIT" | "WITHDRAWAL",
    amount: "",
    cashBankId: "CB-CASH-01",
    txDate: new Date().toISOString().slice(0, 10),
    description: "",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/anggota", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setMembers(json.members || []);
      setAccounts(json.accounts || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat tabungan.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/anggota", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "MUTATE_SAVINGS",
          ...form,
          amount: Number(form.amount || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Mutasi tabungan ${json.data.txId} berhasil dicatat pada Akun Liabilitas 2101.`);
      setForm({ ...form, amount: "", description: "" });
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal mencatat mutasi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageFrame
      title="Tabungan Anggota (Kustodian Liabilitas 2101)"
      description="Pencatatan setoran dan penarikan tabungan anggota jemaat (Natal/Ziarah). Wajib dicatat sebagai Kewajiban (2101), bukan Pendapatan."
    >
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F2B544]/10 border border-[#F2B544]/30 text-xs text-[var(--text-secondary)]">
        <ShieldAlert className="w-4 h-4 text-[#F2B544] mt-0.5 flex-shrink-0" />
        <p>
          <strong>Kaidah Integritas Akuntansi:</strong> Setoran tabungan mendebit Kas/Bank (1xxx) dan mengkredit <strong>Titipan Tabungan Anggota (2101)</strong>. Tidak memengaruhi Total Pemasukan Gereja (4xxx).
        </p>
      </div>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card elevated className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Catat Mutasi Tabungan</CardTitle>
              <CardDescription>Setoran atau pencairan saldo jemaat</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Pilih Anggota *</label>
                  <select
                    required
                    value={form.memberId}
                    onChange={(e) => setForm({ ...form, memberId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                  >
                    <option value="">-- Pilih Anggota --</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName} (Saldo: {formatRupiah(m.savingsBalance)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Jenis Mutasi *</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, direction: "DEPOSIT" })}
                      className={`py-2 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 ${
                        form.direction === "DEPOSIT"
                          ? "bg-[#19B99A]/15 border-[#19B99A] text-[#19B99A]"
                          : "border-[var(--surface-border)]"
                      }`}
                    >
                      <ArrowDownCircle className="w-3.5 h-3.5" /> Setoran
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, direction: "WITHDRAWAL" })}
                      className={`py-2 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 ${
                        form.direction === "WITHDRAWAL"
                          ? "bg-[#F15B78]/15 border-[#F15B78] text-[#F15B78]"
                          : "border-[var(--surface-border)]"
                      }`}
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" /> Penarikan
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Rekening Kas/Bank *</label>
                  <select
                    value={form.cashBankId}
                    onChange={(e) => setForm({ ...form, cashBankId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>{a.bankName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Nominal (Rp) *</label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Keterangan *</label>
                  <input
                    type="text"
                    required
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Contoh: Setoran tabungan natal bulan Desember"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                  />
                </div>

                <Button type="submit" variant="primary" size="md" isLoading={submitting} className="w-full">
                  Posting Mutasi Tabungan
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center gap-2">
                <PiggyBank className="w-4 h-4 text-[#19B99A]" />
                <CardTitle>Saldo Titipan Tabungan per Anggota</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                    <th className="text-left px-4 py-2.5">Kode</th>
                    <th className="text-left px-4 py-2.5">Nama Jemaat</th>
                    <th className="text-left px-4 py-2.5">Wilayah</th>
                    <th className="text-right px-4 py-2.5">Saldo Tabungan (2101)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-2.5 font-mono text-[#19B99A]">{m.memberCode}</td>
                      <td className="px-4 py-2.5 font-semibold">{m.fullName}</td>
                      <td className="px-4 py-2.5 text-[var(--text-muted)]">{m.wilayah}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums">
                        {formatRupiah(m.savingsBalance)}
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

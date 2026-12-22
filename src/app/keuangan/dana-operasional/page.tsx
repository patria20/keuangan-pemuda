"use client";

import * as React from "react";
import { Wallet, Plus, BookOpen } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function DanaOperasionalDanCoaPage() {
  const { showToast } = useApp();
  const [funds, setFunds] = React.useState<any[]>([]);
  const [coa, setCoa] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [coaModal, setCoaModal] = React.useState(false);
  const [coaForm, setCoaForm] = React.useState({
    code: "",
    name: "",
    category: "EXPENSE",
    normalBalance: "DEBIT",
    description: "",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/keuangan", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      setFunds((data.funds || []).filter((f: any) => f.type === "UNRESTRICTED"));
      setCoa(data.coa || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSaveCoa(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/keuangan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPSERT_COA", ...coaForm }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Akun ${json.data.code} berhasil disimpan.`);
      setCoaModal(false);
      setCoaForm({ code: "", name: "", category: "EXPENSE", normalBalance: "DEBIT", description: "" });
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal menyimpan akun.");
    }
  }

  return (
    <PageFrame
      title="Dana Operasional & Bagan Akun (COA)"
      description="Pemantauan Dana Bebas (Unrestricted) untuk pelayanan rutin serta manajemen Chart of Accounts 1xxx–5xxx."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setCoaModal(true)}>
          Tambah / Ubah Akun COA
        </Button>
      }
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {funds.map((f) => (
              <Card key={f.id} elevated className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#19B99A] font-semibold">{f.id}</span>
                  <Badge variant="income" size="sm">DANA BEBAS (UNRESTRICTED)</Badge>
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">{f.name}</h3>
                <p className="text-xs text-[var(--text-muted)]">{f.description}</p>
                <div className="pt-2 border-t border-[var(--surface-border)] flex justify-between items-center">
                  <span className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                    <Wallet className="w-3.5 h-3.5" /> Saldo Operasional Tersedia
                  </span>
                  <span className="text-lg font-bold text-[#19B99A] tabular-nums">
                    {formatRupiah(f.currentBalance)}
                  </span>
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#19B99A]" />
                <div>
                  <CardTitle>Bagan Akun Standar (Chart of Accounts)</CardTitle>
                  <CardDescription>Daftar akun aset (1xxx), liabilitas (2xxx), aset neto (3xxx), pendapatan (4xxx), dan beban (5xxx)</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)] text-[var(--text-secondary)]">
                    <th className="text-left px-4 py-2.5">Kode</th>
                    <th className="text-left px-4 py-2.5">Nama Akun</th>
                    <th className="text-left px-4 py-2.5">Kategori</th>
                    <th className="text-left px-4 py-2.5">Saldo Normal</th>
                    <th className="text-left px-4 py-2.5">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {coa.map((acc) => (
                    <tr key={acc.code} className="hover:bg-[var(--surface-hover)]">
                      <td className="px-4 py-2.5 font-mono font-bold text-[#19B99A]">{acc.code}</td>
                      <td className="px-4 py-2.5 font-semibold text-[var(--text-primary)]">{acc.name}</td>
                      <td className="px-4 py-2.5"><Badge variant="info" size="sm">{acc.category}</Badge></td>
                      <td className="px-4 py-2.5 font-mono">{acc.normalBalance}</td>
                      <td className="px-4 py-2.5 text-[var(--text-muted)]">{acc.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      <Modal isOpen={coaModal} onClose={() => setCoaModal(false)} title="Tambah / Perbarui Akun COA">
        <form onSubmit={handleSaveCoa} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Kode Akun (4 digit) *</label>
              <input
                type="text"
                required
                value={coaForm.code}
                onChange={(e) => setCoaForm({ ...coaForm, code: e.target.value })}
                placeholder="5209"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Kategori</label>
              <select
                value={coaForm.category}
                onChange={(e) =>
                  setCoaForm({
                    ...coaForm,
                    category: e.target.value,
                    normalBalance: e.target.value === "ASSET" || e.target.value === "EXPENSE" ? "DEBIT" : "CREDIT",
                  })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              >
                <option value="ASSET">ASSET (1xxx)</option>
                <option value="LIABILITY">LIABILITY (2xxx)</option>
                <option value="EQUITY">EQUITY (3xxx)</option>
                <option value="REVENUE">REVENUE (4xxx)</option>
                <option value="EXPENSE">EXPENSE (5xxx)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Nama Akun *</label>
            <input
              type="text"
              required
              value={coaForm.name}
              onChange={(e) => setCoaForm({ ...coaForm, name: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Deskripsi</label>
            <input
              type="text"
              value={coaForm.description}
              onChange={(e) => setCoaForm({ ...coaForm, description: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCoaModal(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Simpan Akun</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

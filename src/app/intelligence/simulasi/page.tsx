"use client";

import * as React from "react";
import { Play, ShieldCheck, AlertTriangle } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";

export default function PusatSimulasiPage() {
  const { showToast } = useApp();
  const [form, setForm] = React.useState({
    name: "Simulasi Proyek Renovasi & Penurunan Kolekte",
    description: "Uji ketahanan kas apabila pemasukan turun 10% sambil menjalankan renovasi Rp 50jt",
    horizonMonths: 6,
    incomeChangePct: -10,
    expenseChangePct: 5,
    extraCapitalOutflow: 50000000,
    extraMonthlyMinistryCost: 0,
    reserveFundUsage: 0,
    budgetReductionPct: 0,
  });
  const [result, setResult] = React.useState<any>(null);
  const [running, setRunning] = React.useState(false);

  const runSim = React.useCallback(async (save: boolean) => {
    setRunning(true);
    try {
      const res = await fetch("/api/intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "SIMULATE", ...form, save }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setResult(json.data);
      if (save) showToast("success", `Skenario '${json.data.input.name}' berhasil disimulasikan & disimpan.`);
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal menjalankan simulasi.");
    } finally {
      setRunning(false);
    }
  }, [form, showToast]);

  React.useEffect(() => {
    void runSim(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <PageFrame
      title="Pusat Simulasi Keputusan Keuangan"
      description="Uji dampak keputusan strategis terhadap kas, surplus, dan pos dana terikat tanpa mengubah data transaksi aktual."
    >
      <div className="flex items-center gap-2 p-3 rounded-xl bg-[#16866A]/10 border border-[#16866A]/30 text-xs">
        <ShieldCheck className="w-4 h-4 text-[#16866A] flex-shrink-0" />
        <span>
          <strong>Isolasi Ledger Aktif:</strong> Simulasi berjalan pada sandbox analitik dan{" "}
          <strong>tidak pernah mengubah</strong> saldo kas/bank maupun jurnal aktual gereja.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card elevated className="p-5 space-y-4 text-xs">
          <CardTitle>Parameter Skenario</CardTitle>
          <div className="space-y-3">
            <div>
              <label className="block font-semibold mb-1">Nama Skenario</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">Horizon (Bulan)</label>
                <select
                  value={form.horizonMonths}
                  onChange={(e) => setForm({ ...form, horizonMonths: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                >
                  <option value={3}>3 Bulan</option>
                  <option value={6}>6 Bulan</option>
                  <option value={12}>12 Bulan</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Perubahan Pemasukan (%)</label>
                <input
                  type="number"
                  value={form.incomeChangePct}
                  onChange={(e) => setForm({ ...form, incomeChangePct: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">Perubahan Beban (%)</label>
                <input
                  type="number"
                  value={form.expenseChangePct}
                  onChange={(e) => setForm({ ...form, expenseChangePct: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Efisiensi Anggaran (%)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={form.budgetReductionPct}
                  onChange={(e) => setForm({ ...form, budgetReductionPct: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Belanja Proyek / Pembangunan (Rp)</label>
              <input
                type="number"
                value={form.extraCapitalOutflow}
                onChange={(e) => setForm({ ...form, extraCapitalOutflow: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Tambahan Pelayanan Rutin / Bln (Rp)</label>
              <input
                type="number"
                value={form.extraMonthlyMinistryCost}
                onChange={(e) => setForm({ ...form, extraMonthlyMinistryCost: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] tabular-nums"
              />
            </div>
            <Button
              variant="primary"
              size="md"
              isLoading={running}
              onClick={() => runSim(true)}
              className="w-full"
              leftIcon={<Play className="w-4 h-4" />}
            >
              Jalankan &amp; Simpan Skenario
            </Button>
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          {result && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <KPIScorecard
                  title="Proyeksi Saldo Kas Akhir"
                  valueFormatted={formatRupiah(result.projected.endingCashBalance)}
                  period={`Horizon ${result.input.horizonMonths} Bln`}
                  comparisonLabel={`Ketidakpastian ±${result.projected.uncertaintyBandPct}%`}
                  tooltip="Estimasi total saldo kas & bank pada akhir horizon simulasi."
                  icon={<ShieldCheck className="w-4 h-4" />}
                  accentColor={result.riskLevel === "KRITIS" || result.riskLevel === "TINGGI" ? "rose" : "mint"}
                  statusLabel={`RISIKO ${result.riskLevel}`}
                  statusVariant={result.riskLevel === "RENDAH" ? "income" : result.riskLevel === "SEDANG" ? "warning" : "expense"}
                />
                <KPIScorecard
                  title="Proyeksi Pemasukan Total"
                  valueFormatted={formatRupiah(result.projected.totalIncome)}
                  period={`${result.input.horizonMonths} Bulan`}
                  comparisonLabel={`Baseline: ${formatRupiah(result.baseline.monthlyIncome)}/bln`}
                  tooltip="Akumulasi penerimaan terproyeksi."
                  icon={<ShieldCheck className="w-4 h-4" />}
                  accentColor="mint"
                />
                <KPIScorecard
                  title="Proyeksi Surplus / (Defisit)"
                  valueFormatted={formatRupiah(result.projected.netSurplus)}
                  period={`${result.input.horizonMonths} Bulan`}
                  comparisonLabel={`Total Beban: ${formatRupiah(result.projected.totalExpense)}`}
                  tooltip="Selisih proyeksi pemasukan dikurangi total beban & belanja proyek."
                  icon={<AlertTriangle className="w-4 h-4" />}
                  accentColor={result.projected.netSurplus >= 0 ? "mint" : "rose"}
                />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Waterfall Perubahan Saldo Kas</CardTitle>
                  <CardDescription>Dampak komponen arus kas terhadap posisi saldo akhir</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={result.waterfallSteps}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" />
                        <XAxis dataKey="step" fontSize={11} stroke="#8290A8" />
                        <YAxis fontSize={11} stroke="#8290A8" tickFormatter={(v) => `Rp ${(v / 1000000).toFixed(0)}jt`} />
                        <Tooltip formatter={(val: number) => formatRupiah(val)} />
                        <Bar dataKey="delta" name="Dampak Kas" radius={[4, 4, 0, 0]}>
                          {result.waterfallSteps.map((s: any, idx: number) => (
                            <Cell key={idx} fill={s.delta >= 0 ? "#16866A" : "#E11D48"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="p-5 space-y-3">
                <CardTitle>Dampak per Pos Dana &amp; Rekomendasi</CardTitle>
                <div className="space-y-2 text-xs">
                  {result.fundImpacts.map((fi: any) => (
                    <div key={fi.fundId} className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--surface-border)]">
                      <span className="font-semibold">{fi.fundName}</span>
                      <div className="flex items-center gap-3">
                        <span className="font-mono tabular-nums">{formatRupiah(fi.projectedEnding)}</span>
                        <Badge variant={fi.riskStatus === "AMAN" ? "income" : fi.riskStatus === "WASPADA" ? "warning" : "expense"} size="sm">
                          {fi.riskStatus}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-[var(--surface-border)] space-y-1 text-xs">
                  <p className="font-semibold text-[var(--text-primary)]">Rekomendasi Strategis:</p>
                  {result.recommendations.map((r: string, i: number) => (
                    <p key={i} className="text-[var(--text-secondary)]">• {r}</p>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </PageFrame>
  );
}

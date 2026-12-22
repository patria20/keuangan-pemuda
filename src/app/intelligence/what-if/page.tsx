"use client";

import * as React from "react";
import { Sliders } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatRupiah } from "@/lib/formatters";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

export default function WhatIfAnalysisPage() {
  const [incomePct, setIncomePct] = React.useState(-10);
  const [expensePct, setExpensePct] = React.useState(15);
  const [capex, setCapex] = React.useState(0);
  const [sim, setSim] = React.useState<any>(null);

  React.useEffect(() => {
    const t = setTimeout(() => {
      fetch("/api/intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SIMULATE",
          name: "What-If Live",
          horizonMonths: 6,
          incomeChangePct: incomePct,
          expenseChangePct: expensePct,
          extraCapitalOutflow: capex,
          save: false,
        }),
      })
        .then((r) => r.json())
        .then((j) => {
          if (j.success) setSim(j.data);
        })
        .catch(() => {});
    }, 150);
    return () => clearTimeout(t);
  }, [incomePct, expensePct, capex]);

  return (
    <PageFrame
      title="What-If Analysis & Sensitivitas Kas"
      description="Geser variabel pemasukan, pengeluaran, dan belanja modal secara interaktif untuk melihat kurva perbandingan terhadap baseline."
    >
      <Card elevated className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <Sliders className="w-4 h-4 text-[#19B99A]" />
          <h3 className="text-sm font-bold">Kontrol Sensitivitas Variabel (Horizon 6 Bulan)</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div>
            <div className="flex justify-between font-semibold mb-1">
              <span>Perubahan Pemasukan</span>
              <span className="font-mono text-[#19B99A]">{incomePct >= 0 ? "+" : ""}{incomePct}%</span>
            </div>
            <input
              type="range"
              min={-40}
              max={40}
              step={5}
              value={incomePct}
              onChange={(e) => setIncomePct(Number(e.target.value))}
              className="w-full accent-[#19B99A]"
            />
          </div>
          <div>
            <div className="flex justify-between font-semibold mb-1">
              <span>Perubahan Pengeluaran</span>
              <span className="font-mono text-[#F15B78]">{expensePct >= 0 ? "+" : ""}{expensePct}%</span>
            </div>
            <input
              type="range"
              min={-30}
              max={50}
              step={5}
              value={expensePct}
              onChange={(e) => setExpensePct(Number(e.target.value))}
              className="w-full accent-[#F15B78]"
            />
          </div>
          <div>
            <div className="flex justify-between font-semibold mb-1">
              <span>Belanja Proyek Sekaligus</span>
              <span className="font-mono text-[#F2B544]">{formatRupiah(capex)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={150000000}
              step={10000000}
              value={capex}
              onChange={(e) => setCapex(Number(e.target.value))}
              className="w-full accent-[#F2B544]"
            />
          </div>
        </div>
      </Card>

      {sim && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Proyeksi Lintasan Saldo: Baseline vs What-If</CardTitle>
              <CardDescription>Status Risiko: <Badge variant={sim.riskLevel === "RENDAH" ? "income" : sim.riskLevel === "SEDANG" ? "warning" : "expense"} size="sm">{sim.riskLevel}</Badge></CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sim.monthlyTimeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" />
                    <XAxis dataKey="label" fontSize={11} stroke="#8290A8" />
                    <YAxis fontSize={11} stroke="#8290A8" tickFormatter={(v) => `Rp ${(v / 1000000).toFixed(0)}jt`} />
                    <Tooltip formatter={(val: number) => formatRupiah(val)} />
                    <Legend />
                    <Line type="monotone" dataKey="baselineBalance" name="Baseline Saat Ini" stroke="#8290A8" strokeDasharray="4 4" strokeWidth={2} />
                    <Line type="monotone" dataKey="simulatedBalance" name="Simulasi What-If" stroke="#19B99A" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Matriks Sensitivitas Guncangan</CardTitle>
              <CardDescription>Dampak variasi pemasukan -20% s.d. +20%</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {sim.sensitivityMatrix.map((row: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--surface-border)]">
                  <span className="font-medium">{row.shockLabel}</span>
                  <span className="font-mono font-bold tabular-nums">{formatRupiah(row.endingBalance)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </PageFrame>
  );
}

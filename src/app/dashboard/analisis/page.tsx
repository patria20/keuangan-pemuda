"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { TrendingUp, Percent, Activity, ShieldCheck } from "lucide-react";

export default function AnalisisKeuanganPage() {
  const [data, setData] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/dashboard?period=THIS_YEAR", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setData(json.overview);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <PageFrame title="Analisis Keuangan Komprehensif" description="Memuat rasio dan perbandingan kinerja tahun berjalan...">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-72 w-full" />
      </PageFrame>
    );
  }
  if (err || !data) {
    return (
      <PageFrame title="Analisis Keuangan Komprehensif" description="Rasio kas, efisiensi beban, dan komposisi arus dana.">
        <ErrorState message={err || "Data analisis gagal dimuat."} />
      </PageFrame>
    );
  }

  const income = data.kpis.income.amount || 0;
  const expense = data.kpis.expense.amount || 0;
  const cashBank = data.kpis.cashBank.amount || 0;
  const restricted = data.kpis.restrictedFunds.amount || 0;
  const unrestrictedCash = Math.max(0, cashBank - restricted);
  const surplusRatio = income > 0 ? ((income - expense) / income) * 100 : 0;
  const expenseCoverageMonths = expense > 0 ? unrestrictedCash / expense : 12;

  return (
    <PageFrame
      title="Analisis Keuangan Mendalam"
      description="Evaluasi rasio surplus operasional, efisiensi per kategori, cakupan likuiditas bebas, dan perbandingan periode tahunan."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPIScorecard
          title="Rasio Surplus Operasional"
          valueFormatted={formatPersentase(surplusRatio)}
          unit="RASIO"
          period="Tahun Berjalan"
          comparisonLabel={surplusRatio >= 15 ? "Sehat (>15%)" : "Perlu optimasi"}
          tooltip="(Total Pemasukan - Total Pengeluaran) / Total Pemasukan."
          icon={<Percent className="w-4 h-4" />}
          accentColor={surplusRatio >= 0 ? "mint" : "rose"}
        />
        <KPIScorecard
          title="Likuiditas Dana Bebas"
          valueFormatted={formatRupiah(unrestrictedCash)}
          period="Saat Ini"
          comparisonLabel="Setelah dikurangi dana terikat"
          tooltip="Total Kas & Bank dikurangi seluruh saldo Dana Terikat & Titipan Anggota."
          icon={<ShieldCheck className="w-4 h-4" />}
          accentColor="mint"
        />
        <KPIScorecard
          title="Ketahanan Kas (Runway)"
          valueFormatted={`${expenseCoverageMonths.toFixed(1).replace(".", ",")} Bln`}
          unit="BULAN"
          period="Estimasi Konservatif"
          comparisonLabel="Cakupan beban berjalan"
          tooltip="Berapa lama kas bebas dapat menutup laju pengeluaran periode berjalan."
          icon={<Activity className="w-4 h-4" />}
          accentColor={expenseCoverageMonths >= 3 ? "mint" : "amber"}
        />
        <KPIScorecard
          title="Rasio Dana Terikat / Kas"
          valueFormatted={formatPersentase(cashBank > 0 ? (restricted / cashBank) * 100 : 0)}
          unit="PORSI"
          period="Kustodian"
          comparisonLabel="Wajib terjaga di rekening"
          tooltip="Proporsi kas gereja yang memiliki peruntukan khusus terikat."
          icon={<TrendingUp className="w-4 h-4" />}
          accentColor="amber"
        />
      </div>

      <Card elevated>
        <CardHeader>
          <CardTitle>Perbandingan Anggaran vs Realisasi Belanja</CardTitle>
          <CardDescription>
            Grouped Column Chart — Membandingkan pagu anggaran disetujui dan serapan riil per pos
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.budgetComparison} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" opacity={0.6} />
                <XAxis dataKey="categoryName" stroke="#8290A8" fontSize={11} />
                <YAxis
                  stroke="#8290A8"
                  fontSize={11}
                  tickFormatter={(v) => `Rp ${(v / 1000000).toFixed(0)}jt`}
                />
                <Tooltip
                  formatter={(value: number) => formatRupiah(value)}
                  contentStyle={{
                    backgroundColor: "var(--surface-card)",
                    borderColor: "var(--surface-border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Legend />
                <Bar dataKey="budgeted" name="Plafon Disetujui" fill="#172A45" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Realisasi Aktual" fill="#19B99A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </PageFrame>
  );
}

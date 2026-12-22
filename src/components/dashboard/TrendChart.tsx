"use client";

import * as React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { formatRupiah } from "@/lib/formatters";
import { EmptyState } from "@/components/ui/EmptyState";
import { BarChart3 } from "lucide-react";

interface TrendChartProps {
  data: Array<{
    date: string;
    label: string;
    income: number;
    expense: number;
    net: number;
  }>;
}

export const TrendChart: React.FC<TrendChartProps> = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <Card elevated>
        <CardHeader>
          <CardTitle>Tren Arus Kas (Pemasukan vs Pengeluaran)</CardTitle>
          <CardDescription>Grafik pergerakan penerimaan dan belanja riil</CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            title="Belum Ada Transaksi"
            description="Tidak ada transaksi tercatat pada rentang filter yang dipilih."
            icon={<BarChart3 className="w-6 h-6" />}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card elevated>
      <CardHeader>
        <CardTitle>Tren Arus Kas (Pemasukan vs Pengeluaran)</CardTitle>
        <CardDescription>
          Perbandingan aliran kas masuk dan kas keluar harian/berkala (Area Chart)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16866A" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#16866A" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#E11D48" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#E11D48" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" opacity={0.7} />
              <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                tickFormatter={(val) => `Rp ${(val / 1000000).toFixed(0)}jt`}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const inc = Number(payload[0]?.value || 0);
                    const exp = Number(payload[1]?.value || 0);
                    return (
                      <div className="bg-[#302047] text-white border border-[#68449A] p-3 rounded-xl shadow-xl text-xs space-y-1">
                        <p className="font-semibold text-slate-200 border-b border-white/15 pb-1">
                          Tanggal: {label}
                        </p>
                        <p className="text-[#34d399] font-medium tabular-nums">
                          Pemasukan: {formatRupiah(inc)}
                        </p>
                        <p className="text-[#fb7185] font-medium tabular-nums">
                          Pengeluaran: {formatRupiah(exp)}
                        </p>
                        <p className="text-white font-semibold pt-1 border-t border-white/15 tabular-nums">
                          Net: {formatRupiah(inc - exp)}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend
                formatter={(val) => (
                  <span className="text-xs text-[var(--text-secondary)] font-medium">
                    {val === "income" ? "Pemasukan (Kas Masuk)" : "Pengeluaran (Kas Keluar)"}
                  </span>
                )}
              />
              <Area
                type="monotone"
                dataKey="income"
                stroke="#16866A"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#incomeGradient)"
              />
              <Area
                type="monotone"
                dataKey="expense"
                stroke="#E11D48"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#expenseGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

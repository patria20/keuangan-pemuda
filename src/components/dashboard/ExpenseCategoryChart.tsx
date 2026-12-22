"use client";

import * as React from "react";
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
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import { BarChart2 } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

interface ExpenseCategoryChartProps {
  categories: Array<{
    categoryId: string;
    categoryName: string;
    amount: number;
    percentage: number;
  }>;
}

const BAR_COLORS = ["#172A45", "#F15B78", "#F2B544", "#19B99A", "#6366f1", "#8290A8"];

export const ExpenseCategoryChart: React.FC<ExpenseCategoryChartProps> = ({ categories }) => {
  if (!categories || categories.length === 0) {
    return (
      <Card elevated>
        <CardHeader>
          <CardTitle>Peringkat Pengeluaran per Kategori</CardTitle>
          <CardDescription>Rincian alokasi belanja operasional dan pelayanan</CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            title="Tidak Ada Belanja"
            description="Tidak ada data pengeluaran pada periode filter ini."
            icon={<BarChart2 className="w-6 h-6" />}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card elevated>
      <CardHeader>
        <CardTitle>Peringkat Pengeluaran per Kategori</CardTitle>
        <CardDescription>
          Sorted Horizontal Bar — Identifikasi pos pengeluaran terbesar secara instan
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={categories}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" opacity={0.7} />
              <XAxis
                type="number"
                stroke="#8290A8"
                fontSize={11}
                tickFormatter={(val) => `Rp ${(val / 1000000).toFixed(1)}jt`}
              />
              <YAxis
                type="category"
                dataKey="categoryName"
                stroke="var(--text-secondary)"
                fontSize={11}
                width={135}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload;
                    return (
                      <div className="bg-[var(--surface-card)] border border-[var(--surface-border)] p-3 rounded-lg shadow-xl text-xs space-y-1">
                        <p className="font-semibold text-[var(--text-primary)]">{item.categoryName}</p>
                        <p className="text-[#F15B78] font-bold tabular-nums">
                          {formatRupiah(item.amount)}
                        </p>
                        <p className="text-[var(--text-muted)]">
                          Porsi: {formatPersentase(item.percentage)} dari total pengeluaran
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                {categories.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

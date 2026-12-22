"use client";

import * as React from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import { PieChart as PieIcon } from "lucide-react";

interface IncomeCompositionChartProps {
  categories: Array<{
    categoryId: string;
    categoryName: string;
    amount: number;
    percentage: number;
  }>;
}

const DONUT_COLORS = ["#19B99A", "#172A45", "#F2B544", "#2563eb", "#8290A8"];

export const IncomeCompositionChart: React.FC<IncomeCompositionChartProps> = ({
  categories,
}) => {
  if (!categories || categories.length === 0) {
    return (
      <Card elevated>
        <CardHeader>
          <CardTitle>Komposisi Sumber Pemasukan</CardTitle>
          <CardDescription>Proporsi kolekte, perpuluhan, dan donasi terikat</CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            title="Belum Ada Pemasukan"
            description="Tidak ada data pemasukan pada periode filter ini."
            icon={<PieIcon className="w-6 h-6" />}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card elevated>
      <CardHeader>
        <CardTitle>Komposisi Sumber Pemasukan</CardTitle>
        <CardDescription>
          Donut Chart — Proporsi penerimaan persembahan, perpuluhan, dan donasi
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categories}
                  dataKey="amount"
                  nameKey="categoryName"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {categories.map((_, index) => (
                    <Cell
                      key={`inc-cell-${index}`}
                      fill={DONUT_COLORS[index % DONUT_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      return (
                        <div className="bg-[var(--surface-card)] border border-[var(--surface-border)] p-2.5 rounded-lg shadow-xl text-xs space-y-0.5">
                          <p className="font-semibold text-[var(--text-primary)]">
                            {item.categoryName}
                          </p>
                          <p className="text-[#19B99A] font-bold tabular-nums">
                            {formatRupiah(item.amount)}
                          </p>
                          <p className="text-[var(--text-muted)]">
                            {formatPersentase(item.percentage)}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5">
            {categories.map((c, idx) => (
              <div key={c.categoryId} className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                  />
                  <span className="truncate text-[var(--text-secondary)] font-medium">
                    {c.categoryName}
                  </span>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatRupiah(c.amount)}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] ml-1.5 font-mono">
                    ({formatPersentase(c.percentage)})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

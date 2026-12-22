"use client";

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { formatRupiah } from "@/lib/formatters";

interface FlowDataPoint {
  date: string;
  pemasukan: number;
  pengeluaran: number;
}

interface TransactionFlowChartProps {
  data?: FlowDataPoint[];
}

const DEFAULT_FLOW_DATA: FlowDataPoint[] = [
  { date: "11-15", pemasukan: 21500000, pengeluaran: 0 },
  { date: "11-22", pemasukan: 24500000, pengeluaran: 0 },
  { date: "11-25", pemasukan: 0, pengeluaran: 4200000 },
  { date: "12-01", pemasukan: 18500000, pengeluaran: 0 },
  { date: "12-02", pemasukan: 21250000, pengeluaran: 0 },
  { date: "12-03", pemasukan: 15000000, pengeluaran: 0 },
  { date: "12-04", pemasukan: 0, pengeluaran: 3925000 },
];

export function TransactionFlowChart({ data = DEFAULT_FLOW_DATA }: TransactionFlowChartProps) {
  return (
    <div className="w-full h-56 pt-2">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="flowIncomeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#19B99A" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#19B99A" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="flowExpenseGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F15B78" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#F15B78" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" opacity={0.6} vertical={false} />
          <XAxis
            dataKey="date"
            stroke="#8290A8"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#8290A8"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `Rp ${(v / 1000000).toFixed(0)}Jt`}
          />
          <Tooltip
            content={({ active, payload, label }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-[var(--surface-card)] border border-[var(--surface-border)] p-3 rounded-lg shadow-xl text-xs space-y-1.5">
                    <p className="font-semibold text-[var(--text-primary)] border-b border-[var(--surface-border)] pb-1">
                      Tanggal: {label}
                    </p>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#19B99A] flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#19B99A]" />
                        Pemasukan:
                      </span>
                      <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                        {formatRupiah(Number(payload[0]?.value || 0))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#F15B78] flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#F15B78]" />
                        Pengeluaran:
                      </span>
                      <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                        {formatRupiah(Number(payload[1]?.value || 0))}
                      </span>
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey="pemasukan"
            name="Pemasukan"
            stroke="#19B99A"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#flowIncomeGrad)"
          />
          <Area
            type="monotone"
            dataKey="pengeluaran"
            name="Pengeluaran"
            stroke="#F15B78"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#flowExpenseGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

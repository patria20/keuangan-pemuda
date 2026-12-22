"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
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

export default function ProyeksiKeuanganPage() {
  const [horizon, setHorizon] = React.useState<3 | 6 | 12>(6);
  const [forecast, setForecast] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    setLoading(true);
    fetch(`/api/intelligence?section=forecast&horizon=${horizon}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setForecast(json.data);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [horizon]);

  return (
    <PageFrame
      title="Proyeksi Keuangan & Rentang Ketidakpastian"
      description="Forecasting arus kas 3, 6, dan 12 bulan dengan pita interval kepercayaan (confidence interval) serta dokumentasi keterbatasan model."
      actions={
        <div className="flex gap-1.5">
          {([3, 6, 12] as const).map((h) => (
            <Button
              key={h}
              variant={horizon === h ? "primary" : "outline"}
              size="sm"
              onClick={() => setHorizon(h)}
            >
              {h} Bulan
            </Button>
          ))}
        </div>
      }
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading || !forecast ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="space-y-6">
          <Card elevated>
            <CardHeader>
              <CardTitle>Proyeksi Saldo Kas ({horizon} Bulan ke Depan)</CardTitle>
              <CardDescription>{forecast.methodology}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecast.points}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" />
                    <XAxis dataKey="month" fontSize={11} stroke="#8290A8" />
                    <YAxis fontSize={11} stroke="#8290A8" tickFormatter={(v) => `Rp ${(v / 1000000).toFixed(0)}jt`} />
                    <Tooltip formatter={(val: number) => formatRupiah(val)} />
                    <Legend />
                    <Area type="monotone" dataKey="upperBoundCash" name="Batas Atas Optimis" stroke="#8290A8" fill="#19B99A" fillOpacity={0.12} />
                    <Area type="monotone" dataKey="projectedCash" name="Proyeksi Tengah" stroke="#19B99A" strokeWidth={2.5} fill="#19B99A" fillOpacity={0.22} />
                    <Area type="monotone" dataKey="lowerBoundCash" name="Batas Bawah Konservatif" stroke="#F2B544" fill="#F2B544" fillOpacity={0.08} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-3 pt-3 border-t border-[var(--surface-border)]">
                <strong>Keterbatasan Model:</strong> {forecast.limitations}
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </PageFrame>
  );
}

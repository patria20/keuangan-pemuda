"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";

export default function AnggaranKegiatanPage() {
  const [programs, setPrograms] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/kegiatan", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setPrograms(json.programs || []);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Anggaran Kegiatan & Kepanitiaan"
      description="Rincian pagu anggaran yang direncanakan dan disetujui untuk masing-masing kegiatan pelayanan."
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Tabel Plafon Anggaran per Program</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Kode &amp; Nama Kegiatan</th>
                  <th className="text-left px-4 py-2.5">Komisi / PIC</th>
                  <th className="text-left px-4 py-2.5">Pos Dana</th>
                  <th className="text-right px-4 py-2.5">Direncanakan</th>
                  <th className="text-right px-4 py-2.5">Disetujui</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {programs.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold">{p.name}</p>
                      <p className="font-mono text-[11px] text-[#19B99A]">{p.code}</p>
                    </td>
                    <td className="px-4 py-2.5">{p.commission} ({p.picName})</td>
                    <td className="px-4 py-2.5"><Badge variant="info" size="sm">{p.fundId}</Badge></td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(p.budgetPlanned)}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-[#19B99A] tabular-nums">{formatRupiah(p.budgetApproved)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}

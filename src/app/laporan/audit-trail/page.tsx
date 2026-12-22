"use client";

import * as React from "react";
import { Search, ShieldCheck } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { ReportExportBar } from "@/components/reports/ReportExportBar";

export default function AuditTrailPage() {
  const [rows, setRows] = React.useState<any[]>([]);
  const [search, setSearch] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/laporan?type=audit", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setRows(json.data || []);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = rows.filter(
    (r) =>
      !search.trim() ||
      r.actionType.toLowerCase().includes(search.toLowerCase()) ||
      r.summary.toLowerCase().includes(search.toLowerCase()) ||
      r.actorUserId.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PageFrame
      title="Audit Trail & Jejak Pemeriksaan Internal"
      description="Catatan append-only seluruh transaksi, otorisasi, reversal, rekonsiliasi, dan perubahan konfigurasi sistem."
      actions={<ReportExportBar excelHref="/api/laporan?type=audit&format=excel" />}
    >
      <Card className="p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari aksi audit, aktor pengguna, ID target, atau deskripsi..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
          />
        </div>
      </Card>

      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Waktu &amp; ID Audit</th>
                  <th className="text-left px-4 py-2.5">Aktor</th>
                  <th className="text-left px-4 py-2.5">Aksi &amp; Tabel</th>
                  <th className="text-left px-4 py-2.5">Ringkasan Kejadian</th>
                  <th className="text-center px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5">
                      <p className="font-mono text-[#19B99A]">{r.id}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">{r.timestamp.slice(0, 19).replace("T", " ")}</p>
                    </td>
                    <td className="px-4 py-2.5 font-mono">{r.actorUserId}</td>
                    <td className="px-4 py-2.5">
                      <span className="font-semibold flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-[#19B99A]" /> {r.actionType}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">{r.targetTable} ({r.targetId})</span>
                    </td>
                    <td className="px-4 py-2.5 text-[var(--text-secondary)]">{r.summary}</td>
                    <td className="px-4 py-2.5 text-center">
                      <Badge variant={r.executionStatus === "SUCCESS" ? "income" : "expense"} size="sm">
                        {r.executionStatus}
                      </Badge>
                    </td>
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

"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { ReportExportBar } from "@/components/reports/ReportExportBar";
import { formatRupiah } from "@/lib/formatters";

export default function BukuBesarPage() {
  const [rows, setRows] = React.useState<any[]>([]);
  const [accountCode, setAccountCode] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    setLoading(true);
    const qs = accountCode ? `&accountCode=${accountCode}` : "";
    fetch(`/api/laporan?type=ledger${qs}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setRows(json.data || []);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [accountCode]);

  return (
    <PageFrame
      title="Buku Besar (General Ledger)"
      description="Mutasi kronologis Debit, Kredit, dan Saldo Berjalan per kode akun akuntansi."
      actions={<ReportExportBar excelHref="/api/laporan?type=ledger&format=excel" />}
    >
      <Card className="p-4 flex items-center gap-3 text-xs">
        <span className="font-semibold">Filter Kode Akun:</span>
        <select
          value={accountCode}
          onChange={(e) => setAccountCode(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
        >
          <option value="">Semua Akun GL</option>
          <option value="1101">1101 — Kas Kecil</option>
          <option value="1102">1102 — Bank BCA</option>
          <option value="1103">1103 — Bank BNI Pembangunan</option>
          <option value="2101">2101 — Titipan Tabungan Anggota</option>
          <option value="4101">4101 — Kolekte Ibadah</option>
          <option value="4102">4102 — Persepuluhan</option>
          <option value="5101">5101 — Honorarium</option>
          <option value="5201">5201 — Utilitas</option>
        </select>
      </Card>

      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Mutasi Buku Besar ({rows.length} baris)</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Tanggal &amp; TX</th>
                  <th className="text-left px-4 py-2.5">Akun</th>
                  <th className="text-left px-4 py-2.5">Keterangan</th>
                  <th className="text-right px-4 py-2.5">Debit</th>
                  <th className="text-right px-4 py-2.5">Kredit</th>
                  <th className="text-right px-4 py-2.5">Saldo Berjalan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2.5">
                      <p>{r.txDate}</p>
                      <p className="font-mono text-[10px] text-[#19B99A]">{r.txId}</p>
                    </td>
                    <td className="px-4 py-2.5 font-mono">{r.accountCode} — {r.accountName}</td>
                    <td className="px-4 py-2.5 text-[var(--text-secondary)]">{r.description}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#19B99A]">{r.debit > 0 ? formatRupiah(r.debit) : "-"}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#F15B78]">{r.credit > 0 ? formatRupiah(r.credit) : "-"}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums">{formatRupiah(r.runningBalance)}</td>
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

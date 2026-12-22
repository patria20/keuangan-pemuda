"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState, EmptyState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";

export default function RiwayatPembayaranAnggotaPage() {
  const [history, setHistory] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/anggota", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setHistory(json.history || []);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Riwayat Pembayaran & Mutasi Anggota"
      description="Histori lengkap setoran tabungan kustodian, penarikan saldo, dan pembayaran iuran anggota yang terhubung ke jurnal."
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : history.length === 0 ? (
        <EmptyState title="Belum ada mutasi" description="Belum ada riwayat transaksi anggota." />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Tanggal &amp; TX ID</th>
                  <th className="text-left px-4 py-2.5">Anggota</th>
                  <th className="text-left px-4 py-2.5">Jenis &amp; Akun GL</th>
                  <th className="text-left px-4 py-2.5">Keterangan</th>
                  <th className="text-right px-4 py-2.5">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {history.map((h) => (
                  <tr key={h.id} className="hover:bg-[var(--surface-hover)]">
                    <td className="px-4 py-2.5">
                      <p className="font-mono text-[#19B99A] font-semibold">{h.txId}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{h.txDate}</p>
                    </td>
                    <td className="px-4 py-2.5 font-semibold">{h.memberName}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={h.kind === "SAVINGS_WITHDRAWAL" ? "expense" : "income"} size="sm">
                        {h.kind}
                      </Badge>{" "}
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">Akun {h.accountCode}</span>
                    </td>
                    <td className="px-4 py-2.5 text-[var(--text-secondary)]">{h.description}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums">
                      {formatRupiah(h.amount)}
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

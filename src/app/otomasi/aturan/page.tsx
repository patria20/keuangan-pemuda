"use client";

import * as React from "react";
import { FileSpreadsheet, RefreshCw, Download, Zap } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { useApp } from "@/components/providers/AppProviders";

export default function AutomasiDanSheetsPage() {
  const { showToast } = useApp();
  const [rules, setRules] = React.useState<any[]>([]);
  const [sheets, setSheets] = React.useState<any[]>([]);
  const [syncLogs, setSyncLogs] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/otomasi", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setRules(json.rules || []);
      setSheets(json.sheets || []);
      setSyncLogs(json.syncLogs || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat aturan & workbook.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSyncSheets() {
    try {
      const res = await fetch("/api/otomasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "SYNC_SHEETS" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", json.data.notes);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal menyinkronkan.");
    }
  }

  async function handleToggleRule(id: string) {
    try {
      const res = await fetch("/api/otomasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "TOGGLE_RULE", id }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", "Status aturan automasi diperbarui.");
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal mengubah aturan.");
    }
  }

  return (
    <PageFrame
      title="Automasi Keuangan & Integrasi Google Sheets (24 Sheet)"
      description="Aturan peringatan otomatis serta generator Workbook 24 Sheet Bahasa Indonesia tersinkronisasi dari database utama."
      actions={
        <Button variant="primary" size="sm" onClick={handleSyncSheets} leftIcon={<RefreshCw className="w-4 h-4" />}>
          Sinkronkan 24 Sheet Sekarang
        </Button>
      }
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#F2B544]" />
                <CardTitle>Aturan Automasi Keuangan Aktif</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {rules.map((r) => (
                <div key={r.id} className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--text-primary)]">{r.name}</span>
                      <Badge variant={r.isActive ? "income" : "neutral"} size="sm">{r.isActive ? "AKTIF" : "NONAKTIF"}</Badge>
                    </div>
                    <p className="text-[var(--text-muted)] mt-0.5">
                      Pemicu: <code>{r.triggerEvent}</code> • Kondisi: {r.conditionSummary} &rarr; {r.actionSummary}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => handleToggleRule(r.id)}>
                    {r.isActive ? "Matikan" : "Aktifkan"}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#19B99A]" />
                <div>
                  <CardTitle>Struktur Workbook Google Sheets (24 Sheet Standar Indonesia)</CardTitle>
                  <CardDescription>
                    Google Sheets berfungsi sebagai media integrasi &amp; pelaporan (tidak dapat menimpa database PostgreSQL secara langsung).
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                    <th className="text-left px-4 py-2.5">#</th>
                    <th className="text-left px-4 py-2.5">Nama Sheet</th>
                    <th className="text-left px-4 py-2.5">Judul &amp; Formula Terdokumentasi</th>
                    <th className="text-right px-4 py-2.5">Baris</th>
                    <th className="text-center px-4 py-2.5">Unduh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {sheets.map((s) => (
                    <tr key={s.sheetName} className="hover:bg-[var(--surface-hover)]">
                      <td className="px-4 py-2 font-mono text-[var(--text-muted)]">{s.index}</td>
                      <td className="px-4 py-2 font-mono font-bold text-[#19B99A]">{s.sheetName}</td>
                      <td className="px-4 py-2">
                        <p className="font-semibold text-[var(--text-primary)]">{s.title}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">{s.formulas?.[0] || s.description}</p>
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">{s.rowCount}</td>
                      <td className="px-4 py-2 text-center">
                        <a href={`/api/otomasi?downloadSheet=${encodeURIComponent(s.sheetName)}`}>
                          <Button variant="outline" size="sm" leftIcon={<Download className="w-3 h-3" />}>
                            .xls
                          </Button>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="p-4 text-xs space-y-2">
            <CardTitle>Log Sinkronisasi Terkendali ({syncLogs.length})</CardTitle>
            {syncLogs.map((l) => (
              <div key={l.id} className="flex justify-between items-center py-1.5 border-b border-[var(--surface-border)] last:border-0">
                <span><strong className="font-mono text-[#19B99A]">{l.id}</strong> — {l.notes}</span>
                <Badge variant="income" size="sm">{l.status}</Badge>
              </div>
            ))}
          </Card>
        </div>
      )}
    </PageFrame>
  );
}

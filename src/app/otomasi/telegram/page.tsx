"use client";

import * as React from "react";
import { Bot, Send, ShieldAlert } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { useApp } from "@/components/providers/AppProviders";

export default function TelegramBotPage() {
  const { showToast } = useApp();
  const [logs, setLogs] = React.useState<any[]>([]);
  const [botConfigured, setBotConfigured] = React.useState(false);
  const [command, setCommand] = React.useState("/ringkasan");
  const [role, setRole] = React.useState("TREASURER");
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/otomasi", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setLogs(json.telegramLogs || []);
      setBotConfigured(Boolean(json.botConfigured));
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat data Telegram.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleRunCmd(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/otomasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "TELEGRAM_CMD", command, role }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast(json.data.authorized ? "success" : "warning", `Perintah ${command} diproses.`);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal menjalankan perintah.");
    }
  }

  return (
    <PageFrame
      title="Bot Telegram Keuangan & Notifikasi"
      description="Otomasi perintah ringkasan kas, peringatan saldo rendah, antrean persetujuan, dan audit akses berbasis RBAC Telegram."
    >
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--surface-card)] border border-[var(--surface-border)] text-xs">
        <ShieldAlert className="w-4 h-4 text-[#19B99A] mt-0.5 flex-shrink-0" />
        <p>
          Status Token Bot Eksternal:{" "}
          <Badge variant={botConfigured ? "income" : "warning"} size="sm">
            {botConfigured ? "TELEGRAM_BOT_TOKEN TERKONFIGURASI" : "MODE SIMULASI LOKAL (TOKEN BELUM DIISI DI .ENV)"}
          </Badge>{" "}
          — Setiap perintah tetap diaudit dan ditolak otomatis apabila peran Telegram tidak berhak (misal <code>MEMBER</code>).
        </p>
      </div>

      <Card elevated className="p-5 space-y-4">
        <CardTitle>Konsol Uji Perintah Bot Telegram</CardTitle>
        <form onSubmit={handleRunCmd} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <select
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
          >
            <option value="/ringkasan">/ringkasan (Keuangan)</option>
            <option value="/saldo">/saldo (Kas &amp; Bank)</option>
            <option value="/antrean">/antrean (Persetujuan)</option>
            <option value="/peringatan">/peringatan (Kesehatan)</option>
            <option value="/backup">/backup (Status Backup)</option>
          </select>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
          >
            <option value="TREASURER">Peran: TREASURER (Berhak)</option>
            <option value="PASTOR">Peran: PASTOR (Berhak)</option>
            <option value="AUDITOR">Peran: AUDITOR (Berhak)</option>
            <option value="MEMBER">Peran: MEMBER (Ditolak RBAC)</option>
          </select>
          <div className="sm:col-span-2 flex gap-2">
            <Button type="submit" variant="primary" size="md" leftIcon={<Send className="w-4 h-4" />}>
              Kirim Perintah Bot
            </Button>
          </div>
        </form>
      </Card>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#19B99A]" />
              <div>
                <CardTitle>Log Aktivitas &amp; Otorisasi Bot Telegram</CardTitle>
                <CardDescription>Seluruh interaksi bot tercatat untuk kepatuhan keamanan</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {logs.map((l) => (
              <div key={l.id} className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] space-y-1.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#19B99A]">{l.command}</span>
                    <Badge variant={l.authorized ? "income" : "expense"} size="sm">
                      {l.authorized ? "OTORISASI SAH" : "DITOLAK RBAC"}
                    </Badge>
                    <span className="font-mono text-[var(--text-muted)]">{l.mappedRole}</span>
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)]">{l.timestamp.slice(0, 19).replace("T", " ")}</span>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-[var(--text-primary)] bg-[var(--surface-card)] p-2.5 rounded border border-[var(--surface-border)]">
                  {l.responsePreview}
                </pre>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}

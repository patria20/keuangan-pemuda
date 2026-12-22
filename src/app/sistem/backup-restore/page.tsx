"use client";

import * as React from "react";
import { HardDriveDownload, ShieldCheck, RefreshCw } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { useApp } from "@/components/providers/AppProviders";

export default function BackupRestorePage() {
  const { showToast } = useApp();
  const [backups, setBackups] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sistem?section=backup", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setBackups(json.backups || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat backup.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreateBackup() {
    try {
      const res = await fetch("/api/sistem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CREATE_BACKUP", backupType: "MANUAL" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Snapshot ${json.data.fileName} berhasil dibuat & diverifikasi SHA-256.`);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Akses ditolak.");
    }
  }

  async function handleTestRestore(backupId: string) {
    try {
      const res = await fetch("/api/sistem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "TEST_RESTORE", backupId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", json.data.restoreTestResult);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Uji pemulihan gagal.");
    }
  }

  return (
    <PageFrame
      title="Pusat Backup & Disaster Recovery"
      description="Pencadangan terenkripsi, verifikasi checksum SHA-256, target RPO 24 jam / RTO 2 jam, dan uji pemulihan berkala."
      actions={
        <Button variant="primary" size="sm" onClick={handleCreateBackup} leftIcon={<HardDriveDownload className="w-4 h-4" />}>
          Buat Snapshot Backup Manual
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <Card className="p-4">
          <span className="text-[var(--text-muted)]">Target RPO (Recovery Point Objective)</span>
          <p className="text-lg font-bold text-[#16866A] mt-1">≤ 24 Jam (Backup Harian)</p>
        </Card>
        <Card className="p-4">
          <span className="text-[var(--text-muted)]">Target RTO (Recovery Time Objective)</span>
          <p className="text-lg font-bold text-[#16866A] mt-1">≤ 2 Jam (Skrip Teruji)</p>
        </Card>
        <Card className="p-4">
          <span className="text-[var(--text-muted)]">Skrip Operasional CLI</span>
          <p className="font-mono text-[11px] mt-1">scripts/backup-db.ps1 &amp; restore-db.ps1</p>
        </Card>
      </div>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Riwayat Snapshot &amp; Uji Pemulihan ({backups.length})</CardTitle>
            <CardDescription>Setiap arsip disertai hash SHA-256 untuk menjamin bebas korupsi data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {backups.map((b) => (
              <div key={b.id} className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-[#16866A]">{b.fileName}</span>
                    <Badge variant="income" size="sm">{b.backupType}</Badge>
                    <Badge variant={b.verified ? "income" : "warning"} size="sm">
                      {b.verified ? "SHA-256 VALID" : "BELUM VERIFIKASI"}
                    </Badge>
                  </div>
                  <p className="font-mono text-[10px] text-[var(--text-muted)] break-all">
                    SHA-256: {b.sha256}
                  </p>
                  {b.restoreTestResult && (
                    <p className="text-[#16866A] flex items-center gap-1 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" /> {b.restoreTestResult}
                    </p>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleTestRestore(b.id)}
                  leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                >
                  Uji Restore
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}

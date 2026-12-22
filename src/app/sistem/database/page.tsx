"use client";

import * as React from "react";
import { Database, ShieldCheck } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";

export default function DatabaseManagementPage() {
  const [db, setDb] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/sistem?section=database", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setDb(json.databaseStatus);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Status & Arsitektur Basis Data PostgreSQL"
      description="Pemeriksaan konektivitas PostgreSQL, presisi kolom Decimal(19, 2), dan kesiapan migrasi Prisma ORM."
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading || !db ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card elevated className="p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <Database className="w-6 h-6 text-[#19B99A]" />
              <div>
                <h3 className="text-base font-bold">{db.provider}</h3>
                <p className="text-xs text-[var(--text-muted)]">Presisi Moneter: {db.decimalPrecision}</p>
              </div>
            </div>
            <Badge variant={db.status === "CONNECTED" ? "income" : "warning"}>
              {db.status}
            </Badge>
          </div>
          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] text-xs space-y-1.5">
            <p className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#19B99A]" /> Catatan Operasional Jujur:
            </p>
            <p className="text-[var(--text-secondary)]">
              {db.status === "CONNECTED"
                ? `PostgreSQL merespons dalam ${db.latencyMs} ms.`
                : "PostgreSQL server pada localhost:5432 saat ini belum aktif di host (Docker/Postgres daemon tidak menyala). Platform berjalan menggunakan Unified Ledger in-memory yang deterministik sembari tetap menjaga skema Prisma & DDL migrasi siap produksi."}
            </p>
          </div>
        </Card>
      )}
    </PageFrame>
  );
}

"use client";

import * as React from "react";
import { Check, Minus } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";

export default function HakAksesRbacPage() {
  const [matrix, setMatrix] = React.useState<Record<string, string[]>>({});
  const [roles, setRoles] = React.useState<string[]>([]);
  const [permissions, setPermissions] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/sistem?section=rbac", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error);
        setMatrix(json.roleMatrix || {});
        setRoles(json.allRoles || []);
        setPermissions(json.allPermissions || []);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageFrame
      title="Matriks Hak Akses (RBAC 8 Peran)"
      description="Pemeriksaan izin eksplisit yang ditegakkan di sisi server (server-side assertPermission) untuk seluruh endpoint dan layanan."
    >
      {err ? (
        <ErrorState message={err} />
      ) : loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Matriks Izin ({permissions.length} Permission × {roles.length} Role)</CardTitle>
            <CardDescription>Auditor bersifat strictly read-only; Member hanya melihat data pribadi; Tier 3 hanya oleh Pastor/Super Admin</CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-3 py-2.5 sticky left-0 bg-[var(--surface-subtle)]">Permission</th>
                  {roles.map((r) => (
                    <th key={r} className="text-center px-2 py-2.5 font-mono">{r}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {permissions.map((perm) => (
                  <tr key={perm} className="hover:bg-[var(--surface-hover)]">
                    <td className="px-3 py-2 font-mono font-semibold sticky left-0 bg-[var(--surface-card)]">{perm}</td>
                    {roles.map((role) => {
                      const allowed = (matrix[role] || []).includes(perm);
                      return (
                        <td key={role} className="px-2 py-2 text-center">
                          {allowed ? (
                            <Check className="w-4 h-4 text-[#19B99A] mx-auto" />
                          ) : (
                            <Minus className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-40 mx-auto" />
                          )}
                        </td>
                      );
                    })}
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

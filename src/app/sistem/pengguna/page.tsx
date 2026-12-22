"use client";

import * as React from "react";
import { Users, Plus } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { useApp } from "@/components/providers/AppProviders";

export default function PenggunaSistemPage() {
  const { showToast } = useApp();
  const [users, setUsers] = React.useState<any[]>([]);
  const [roles, setRoles] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    username: "",
    email: "",
    fullName: "",
    role: "RECORDER",
    department: "KEUANGAN",
    password: "",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sistem?section=users", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setUsers(json.users || []);
      setRoles(json.allRoles || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat pengguna.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/sistem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CREATE_USER", ...form }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Pengguna '${json.data.username}' berhasil dibuat.`);
      setModalOpen(false);
      setForm({ username: "", email: "", fullName: "", role: "RECORDER", department: "KEUANGAN", password: "" });
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal membuat pengguna.");
    }
  }

  async function handleToggleActive(u: any) {
    try {
      const res = await fetch("/api/sistem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_USER", userId: u.id, isActive: !u.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Status ${u.username} diubah menjadi ${!u.isActive ? "AKTIF" : "NONAKTIF"}.`);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Akses ditolak.");
    }
  }

  return (
    <PageFrame
      title="Manajemen Pengguna & Akun Resmi"
      description="Kelola akun pengguna, penetapan 8 peran RBAC, status aktif, dan enkripsi sandi Scrypt."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
          Tambah Pengguna Baru
        </Button>
      }
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)]">
                  <th className="text-left px-4 py-2.5">Username &amp; Nama</th>
                  <th className="text-left px-4 py-2.5">Peran (Role)</th>
                  <th className="text-left px-4 py-2.5">Departemen</th>
                  <th className="text-center px-4 py-2.5">Status</th>
                  <th className="text-center px-4 py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[var(--text-primary)]">{u.fullName}</p>
                      <p className="font-mono text-[11px] text-[#19B99A]">@{u.username} • {u.email}</p>
                    </td>
                    <td className="px-4 py-2.5"><Badge variant="info" size="sm">{u.role}</Badge></td>
                    <td className="px-4 py-2.5 text-[var(--text-muted)]">{u.department}</td>
                    <td className="px-4 py-2.5 text-center">
                      <Badge variant={u.isActive ? "income" : "expense"} size="sm">
                        {u.isActive ? "AKTIF" : "NONAKTIF"}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <Button variant="outline" size="sm" onClick={() => handleToggleActive(u)}>
                        {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Pengguna Baru">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Username *</label>
              <input type="text" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Email *</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Nama Lengkap *</label>
            <input type="text" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Peran RBAC *</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]">
                {roles.map((r) => (<option key={r} value={r}>{r}</option>))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Kata Sandi Awal (min 8) *</label>
              <input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm" leftIcon={<Users className="w-4 h-4" />}>Buat Pengguna</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}

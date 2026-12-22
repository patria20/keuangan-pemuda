"use client";

import * as React from "react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { PermissionDenied } from "@/components/ui/PermissionDenied";
import { UserCog, Plus, ShieldCheck, UserX, UserCheck } from "lucide-react";

interface StaffItem {
  id: string;
  fullName: string;
  username: string;
  phoneNumber: string;
  jobTitle: string;
  staffType: string;
  isActive: boolean;
  startedAt: string;
  assignedActivityIds: string[];
  assignedMemberIds: string[];
}

interface StaffTypeMeta {
  key: string;
  label: string;
  permissions: string[];
}

export default function ManajemenPetugasPage() {
  const [staffList, setStaffList] = React.useState<StaffItem[]>([]);
  const [staffTypes, setStaffTypes] = React.useState<StaffTypeMeta[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [denied, setDenied] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [showForm, setShowForm] = React.useState(false);

  const [fullName, setFullName] = React.useState("");
  const [phoneNumber, setPhoneNumber] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [staffType, setStaffType] = React.useState("PETUGAS_PENAGIHAN");
  const [assignedActivities, setAssignedActivities] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/petugas", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        setDenied(true);
        return;
      }
      const json = await res.json();
      if (!json.success) {
        setError(json.error || "Gagal memuat data petugas.");
        return;
      }
      setStaffList(json.data || []);
      setStaffTypes(json.staffTypes || []);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/petugas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE",
          fullName,
          phoneNumber,
          username,
          password,
          jobTitle,
          staffType,
          assignedActivityIds: assignedActivities
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal menambahkan petugas.");
        return;
      }
      setFullName("");
      setPhoneNumber("");
      setUsername("");
      setPassword("");
      setJobTitle("");
      setAssignedActivities("");
      setShowForm(false);
      await loadData();
    } catch {
      setError("Terjadi kesalahan saat menyimpan data petugas.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: StaffItem) {
    const res = await fetch("/api/petugas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE",
        staffId: item.id,
        isActive: !item.isActive,
      }),
    });
    if (res.ok) await loadData();
  }

  if (denied) {
    return (
      <PermissionDenied
        title="AKSES DIBATASI"
        description="Manajemen Petugas hanya dapat diakses oleh OWNER Pemuda GMIM."
        backHref="/dashboard"
      />
    );
  }

  return (
    <PageFrame
      title="Manajemen Petugas"
      description="Kelola akun petugas berbasis tugas dan batas kewenangan (Task-Based Staff Access)."
      actions={
        <Button
          onClick={() => setShowForm((s) => !s)}
          className="!bg-[#43236B] hover:!bg-[#302047] !text-white"
          leftIcon={<Plus className="w-4 h-4" />}
        >
          {showForm ? "Tutup Form" : "Tambah Petugas"}
        </Button>
      }
    >
      {error && (
        <div className="p-3 rounded-xl border border-[#C74747]/30 bg-[#C74747]/10 text-sm text-[#C74747]">
          {error}
        </div>
      )}

      {showForm && (
        <Card elevated>
          <CardHeader>
            <CardTitle>Tambah Akun Petugas Baru</CardTitle>
            <CardDescription>
              Petugas hanya dapat mengakses tugas yang diberikan OWNER (tidak melihat saldo kas, rekening bank, atau utang internal rahasia).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Nama Lengkap
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                  placeholder="Contoh: Kevin Rumondor"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Nomor Telepon
                </label>
                <input
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                  placeholder="0812xxxxxxxx"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Username Login
                </label>
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                  placeholder="kevin_penagihan"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Password Awal (min. 8 karakter)
                </label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                  placeholder="Password awal petugas"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Jenis Petugas
                </label>
                <select
                  value={staffType}
                  onChange={(e) => setStaffType(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                >
                  {staffTypes.map((st) => (
                    <option key={st.key} value={st.key}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Jabatan (Opsional)
                </label>
                <input
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                  placeholder="Koordinator Penagihan Bazar"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  ID Kegiatan yang Ditugaskan (pisahkan dengan koma)
                </label>
                <input
                  value={assignedActivities}
                  onChange={(e) => setAssignedActivities(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                  placeholder="Contoh: ACT-PISANG-GORENG, ACT-BAZAR-NATAL"
                />
              </div>
              <div className="md:col-span-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  isLoading={saving}
                  className="!bg-[#43236B] hover:!bg-[#302047] !text-white"
                >
                  Simpan Petugas
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card elevated>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="w-5 h-5 text-[#43236B] dark:text-[#D8C8EC]" />
            Daftar Petugas Terdaftar
          </CardTitle>
          <CardDescription>
            Setiap petugas hanya melihat dan mengelola data sesuai penugasan OWNER.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-[var(--text-muted)] py-6">Memuat daftar petugas...</p>
          ) : staffList.length === 0 ? (
            <EmptyState
              title="Belum Ada Petugas"
              description="Tambahkan petugas penagihan, iuran, tabungan, atau administrasi untuk membantu operasional secara terbatas."
              icon={<ShieldCheck className="w-6 h-6" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--surface-border)] text-left text-xs text-[var(--text-muted)]">
                    <th className="py-2.5 pr-4">Nama / Username</th>
                    <th className="py-2.5 pr-4">Jenis Tugas</th>
                    <th className="py-2.5 pr-4">Penugasan Kegiatan</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {staffList.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-[var(--text-primary)]">{item.fullName}</div>
                        <div className="text-xs text-[var(--text-muted)]">
                          @{item.username} • {item.phoneNumber}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="info" size="sm">
                          {item.jobTitle}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">
                        {item.assignedActivityIds.length > 0
                          ? item.assignedActivityIds.join(", ")
                          : "Belum ada"}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={item.isActive ? "income" : "expense"} size="sm">
                          {item.isActive ? "AKTIF" : "NONAKTIF"}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void toggleStatus(item)}
                          leftIcon={
                            item.isActive ? (
                              <UserX className="w-3.5 h-3.5" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5" />
                            )
                          }
                        >
                          {item.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </PageFrame>
  );
}

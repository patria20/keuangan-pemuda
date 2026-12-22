/**
 * Task-Based Staff Access Control & Assignment Engine
 * Pemuda GMIM Finance — SINGLE OWNER + TASK-BASED STAFF ACCESS + PRIVATE MEMBER SELF-SERVICE
 *
 * Enforces server-side:
 * - Role + Permission + Resource + Assignment Scope
 * - Zero privilege escalation (staff cannot alter own permissions or become OWNER)
 * - Strict isolation from OWNER confidential Internal Debt, org cash/bank balances, and system settings
 */

import { recordAuditLog } from "@/modules/audit/audit-logger";

export type StaffType =
  | "PETUGAS_PENAGIHAN"
  | "PETUGAS_IURAN"
  | "PETUGAS_TABUNGAN"
  | "PETUGAS_ADMINISTRASI"
  | "PETUGAS_KEGIATAN"
  | "PETUGAS_VIEW_ONLY";

export type GranularPermission =
  | "VIEW_ASSIGNED_ACTIVITIES"
  | "MANAGE_ACTIVITY_ITEMS"
  | "RECORD_COLLECTION_PAYMENT"
  | "SEND_REMINDER"
  | "VIEW_ASSIGNED_MEMBERS"
  | "MANAGE_MEMBERS"
  | "VIEW_ASSIGNED_DUES"
  | "RECORD_DUES_PAYMENT"
  | "VIEW_ASSIGNED_SAVINGS"
  | "RECORD_SAVINGS_DEPOSIT"
  | "REQUEST_SAVINGS_WITHDRAWAL"
  | "VIEW_OWN_COLLECTION_HISTORY";

export const STAFF_TYPE_LABELS: Record<StaffType, string> = {
  PETUGAS_PENAGIHAN: "Petugas Penagihan",
  PETUGAS_IURAN: "Petugas Iuran",
  PETUGAS_TABUNGAN: "Petugas Tabungan",
  PETUGAS_ADMINISTRASI: "Petugas Administrasi Anggota",
  PETUGAS_KEGIATAN: "Petugas Kegiatan / Pencarian Dana",
  PETUGAS_VIEW_ONLY: "Petugas View Only",
};

export const STAFF_DEFAULT_REDIRECT: Record<StaffType, string> = {
  PETUGAS_PENAGIHAN: "/keuangan/pencarian-dana",
  PETUGAS_IURAN: "/anggota/iuran-pemuda",
  PETUGAS_TABUNGAN: "/anggota/tabungan",
  PETUGAS_ADMINISTRASI: "/anggota",
  PETUGAS_KEGIATAN: "/keuangan/pencarian-dana",
  PETUGAS_VIEW_ONLY: "/keuangan/pencarian-dana",
};

export const STAFF_PERMISSIONS_MATRIX: Record<StaffType, GranularPermission[]> = {
  PETUGAS_PENAGIHAN: [
    "VIEW_ASSIGNED_ACTIVITIES",
    "RECORD_COLLECTION_PAYMENT",
    "SEND_REMINDER",
    "VIEW_OWN_COLLECTION_HISTORY",
  ],
  PETUGAS_IURAN: [
    "VIEW_ASSIGNED_MEMBERS",
    "VIEW_ASSIGNED_DUES",
    "RECORD_DUES_PAYMENT",
    "SEND_REMINDER",
    "VIEW_OWN_COLLECTION_HISTORY",
  ],
  PETUGAS_TABUNGAN: [
    "VIEW_ASSIGNED_MEMBERS",
    "VIEW_ASSIGNED_SAVINGS",
    "RECORD_SAVINGS_DEPOSIT",
    "REQUEST_SAVINGS_WITHDRAWAL",
    "VIEW_OWN_COLLECTION_HISTORY",
  ],
  PETUGAS_ADMINISTRASI: [
    "VIEW_ASSIGNED_MEMBERS",
    "MANAGE_MEMBERS",
  ],
  PETUGAS_KEGIATAN: [
    "VIEW_ASSIGNED_ACTIVITIES",
    "MANAGE_ACTIVITY_ITEMS",
    "RECORD_COLLECTION_PAYMENT",
    "VIEW_OWN_COLLECTION_HISTORY",
  ],
  PETUGAS_VIEW_ONLY: [
    "VIEW_ASSIGNED_ACTIVITIES",
    "VIEW_ASSIGNED_MEMBERS",
    "VIEW_OWN_COLLECTION_HISTORY",
  ],
};

export interface StaffProfile {
  id: string;
  userId: string;
  fullName: string;
  username: string;
  phoneNumber: string;
  jobTitle: string;
  staffType: StaffType;
  isActive: boolean;
  startedAt: string;
  assignedActivityIds: string[];
  assignedMemberIds: string[];
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

const globalStaff = globalThis as unknown as {
  __cfStaffProfiles?: Map<string, StaffProfile>;
};

const staffStore: Map<string, StaffProfile> =
  globalStaff.__cfStaffProfiles ?? new Map();
globalStaff.__cfStaffProfiles = staffStore;

export class StaffAccessService {
  static createStaff(input: {
    userId: string;
    fullName: string;
    username: string;
    phoneNumber: string;
    jobTitle: string;
    staffType: StaffType;
    startedAt?: string;
    assignedActivityIds?: string[];
    assignedMemberIds?: string[];
    notes?: string;
    actorUserId: string;
  }): StaffProfile {
    if (!input.fullName.trim() || !input.username.trim() || !input.phoneNumber.trim()) {
      throw new Error("Nama lengkap, username, dan nomor telepon petugas wajib diisi.");
    }

    const now = new Date().toISOString();
    const id = `STF-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const profile: StaffProfile = {
      id,
      userId: input.userId,
      fullName: input.fullName.trim(),
      username: input.username.trim(),
      phoneNumber: input.phoneNumber.trim(),
      jobTitle: input.jobTitle.trim() || STAFF_TYPE_LABELS[input.staffType],
      staffType: input.staffType,
      isActive: true,
      startedAt: input.startedAt || now.slice(0, 10),
      assignedActivityIds: [...new Set(input.assignedActivityIds ?? [])],
      assignedMemberIds: [...new Set(input.assignedMemberIds ?? [])],
      notes: input.notes?.trim() || undefined,
      createdBy: input.actorUserId,
      createdAt: now,
      updatedAt: now,
    };

    staffStore.set(id, profile);
    return profile;
  }

  static listStaff(): StaffProfile[] {
    return Array.from(staffStore.values());
  }

  static getById(staffId: string): StaffProfile | null {
    return staffStore.get(staffId) ?? null;
  }

  static getByUserId(userId: string): StaffProfile | null {
    for (const s of staffStore.values()) {
      if (s.userId === userId) return s;
    }
    return null;
  }

  static updateStaff(
    staffId: string,
    patch: Partial<{
      fullName: string;
      phoneNumber: string;
      jobTitle: string;
      staffType: StaffType;
      isActive: boolean;
      assignedActivityIds: string[];
      assignedMemberIds: string[];
      notes: string;
    }>
  ): StaffProfile {
    const existing = staffStore.get(staffId);
    if (!existing) throw new Error(`Petugas '${staffId}' tidak ditemukan.`);

    const updated: StaffProfile = {
      ...existing,
      ...(patch.fullName !== undefined ? { fullName: patch.fullName.trim() } : {}),
      ...(patch.phoneNumber !== undefined ? { phoneNumber: patch.phoneNumber.trim() } : {}),
      ...(patch.jobTitle !== undefined ? { jobTitle: patch.jobTitle.trim() } : {}),
      ...(patch.staffType !== undefined ? { staffType: patch.staffType } : {}),
      ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
      ...(patch.assignedActivityIds !== undefined
        ? { assignedActivityIds: [...new Set(patch.assignedActivityIds)] }
        : {}),
      ...(patch.assignedMemberIds !== undefined
        ? { assignedMemberIds: [...new Set(patch.assignedMemberIds)] }
        : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes.trim() } : {}),
      updatedAt: new Date().toISOString(),
    };

    staffStore.set(staffId, updated);
    return updated;
  }

  static hasPermission(staff: StaffProfile, permission: GranularPermission): boolean {
    if (!staff.isActive) return false;
    return STAFF_PERMISSIONS_MATRIX[staff.staffType].includes(permission);
  }

  static canAccessActivity(staff: StaffProfile, activityId: string): boolean {
    if (!staff.isActive) return false;
    if (!this.hasPermission(staff, "VIEW_ASSIGNED_ACTIVITIES")) return false;
    return staff.assignedActivityIds.includes(activityId);
  }

  static canAccessMember(staff: StaffProfile, memberId: string): boolean {
    if (!staff.isActive) return false;
    if (!this.hasPermission(staff, "VIEW_ASSIGNED_MEMBERS")) return false;
    return staff.assignedMemberIds.includes(memberId);
  }

  static async assertStaffPermission(
    staff: StaffProfile,
    permission: GranularPermission,
    resourceId?: string
  ): Promise<void> {
    if (!this.hasPermission(staff, permission)) {
      await recordAuditLog({
        actorUserId: staff.userId,
        actionType: "STAFF_ACCESS_DENIED",
        targetTable: "staff_permissions",
        targetId: resourceId ?? permission,
        executionStatus: "BLOCKED",
        newState: { staffType: staff.staffType, requestedPermission: permission },
      });
      throw new Error(
        `AKSES DIBATASI: Petugas '${staff.fullName}' tidak memiliki izin '${permission}'.`
      );
    }
  }

  static _clearForTest(): void {
    staffStore.clear();
  }
}

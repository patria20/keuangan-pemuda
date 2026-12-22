import { Role } from "@prisma/client";

/**
 * Explicit System Permissions
 */
export enum Permission {
  // Sistem & Konfigurasi
  MANAGE_SYSTEM = "MANAGE_SYSTEM",
  MANAGE_USERS = "MANAGE_USERS",
  MANAGE_ROLES = "MANAGE_ROLES",
  VIEW_AUDIT_LOGS = "VIEW_AUDIT_LOGS",
  MANAGE_BACKUP = "MANAGE_BACKUP",

  // Master Data Keuangan
  MANAGE_COA = "MANAGE_COA",
  MANAGE_FUNDS = "MANAGE_FUNDS",
  MANAGE_ACCOUNTS = "MANAGE_ACCOUNTS",

  // Transaksi
  CREATE_INCOME = "CREATE_INCOME",
  CREATE_EXPENSE_DRAFT = "CREATE_EXPENSE_DRAFT",
  POST_EXPENSE_TIER1 = "POST_EXPENSE_TIER1",     // < Rp 500.000
  APPROVE_EXPENSE_TIER2 = "APPROVE_EXPENSE_TIER2", // Rp 500rb - Rp 5jt (Bendahara)
  APPROVE_EXPENSE_TIER3 = "APPROVE_EXPENSE_TIER3", // > Rp 5jt (Pimpinan/Gembala)
  TRANSFER_CASH_BANK = "TRANSFER_CASH_BANK",
  REVERSE_TRANSACTION = "REVERSE_TRANSACTION",
  VIEW_TRANSACTIONS = "VIEW_TRANSACTIONS",

  // Anggaran & Perencanaan
  MANAGE_BUDGET = "MANAGE_BUDGET",
  APPROVE_BUDGET = "APPROVE_BUDGET",
  VIEW_BUDGET = "VIEW_BUDGET",

  // Laporan & Analitik
  VIEW_FINANCIAL_REPORTS = "VIEW_FINANCIAL_REPORTS",
  EXPORT_REPORTS = "EXPORT_REPORTS",
  ACCESS_INTELLIGENCE = "ACCESS_INTELLIGENCE", // Simulasi, Forecast, Analisis Risiko

  // Keuangan Anggota
  VIEW_MEMBER_FINANCE_SELF = "VIEW_MEMBER_FINANCE_SELF",
  MANAGE_MEMBER_SAVINGS = "MANAGE_MEMBER_SAVINGS",
}

/**
 * 8 Explicit Roles Permission Matrix (Server-Side Enforced)
 */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  // 0. Single Owner: Akses penuh administrasi & tata kelola Pemuda GMIM Finance
  [Role.OWNER]: Object.values(Permission),

  // 1. Super Admin (legacy compatibility)
  [Role.SUPER_ADMIN]: Object.values(Permission),

  // 2. Administrator Sistem: Pemeliharaan teknis, user, backup, audit
  [Role.SYSTEM_ADMIN]: [
    Permission.MANAGE_SYSTEM,
    Permission.MANAGE_USERS,
    Permission.MANAGE_ROLES,
    Permission.VIEW_AUDIT_LOGS,
    Permission.MANAGE_BACKUP,
    Permission.VIEW_TRANSACTIONS,
    Permission.VIEW_FINANCIAL_REPORTS,
  ],

  // 3. Bendahara: Pengelolaan kas, pencatatan, approval Tier 2, laporan, reversal
  [Role.TREASURER]: [
    Permission.VIEW_AUDIT_LOGS,
    Permission.MANAGE_COA,
    Permission.MANAGE_FUNDS,
    Permission.MANAGE_ACCOUNTS,
    Permission.CREATE_INCOME,
    Permission.CREATE_EXPENSE_DRAFT,
    Permission.POST_EXPENSE_TIER1,
    Permission.APPROVE_EXPENSE_TIER2,
    Permission.TRANSFER_CASH_BANK,
    Permission.REVERSE_TRANSACTION,
    Permission.VIEW_TRANSACTIONS,
    Permission.MANAGE_BUDGET,
    Permission.VIEW_BUDGET,
    Permission.VIEW_FINANCIAL_REPORTS,
    Permission.EXPORT_REPORTS,
    Permission.ACCESS_INTELLIGENCE,
    Permission.VIEW_MEMBER_FINANCE_SELF,
    Permission.MANAGE_MEMBER_SAVINGS,
  ],

  // 4. Wakil Bendahara: Pencatatan pemasukan, pembuatan draft pengeluaran, input mutasi
  [Role.DEPUTY_TREASURER]: [
    Permission.CREATE_INCOME,
    Permission.CREATE_EXPENSE_DRAFT,
    Permission.POST_EXPENSE_TIER1,
    Permission.VIEW_TRANSACTIONS,
    Permission.VIEW_BUDGET,
    Permission.VIEW_FINANCIAL_REPORTS,
    Permission.EXPORT_REPORTS,
    Permission.VIEW_MEMBER_FINANCE_SELF,
    Permission.MANAGE_MEMBER_SAVINGS,
  ],

  // 5. Pemeriksa / Auditor: Pengawasan menyeluruh read-only & forensik audit log
  [Role.AUDITOR]: [
    Permission.VIEW_AUDIT_LOGS,
    Permission.VIEW_TRANSACTIONS,
    Permission.VIEW_BUDGET,
    Permission.VIEW_FINANCIAL_REPORTS,
    Permission.EXPORT_REPORTS,
    Permission.ACCESS_INTELLIGENCE,
  ],

  // 6. Pengurus / Pimpinan (Gembala Sidang): Otorisasi pengeluaran besar (Tier 3) & pengesahan anggaran
  [Role.PASTOR]: [
    Permission.VIEW_AUDIT_LOGS,
    Permission.APPROVE_EXPENSE_TIER2,
    Permission.APPROVE_EXPENSE_TIER3,
    Permission.APPROVE_BUDGET,
    Permission.VIEW_TRANSACTIONS,
    Permission.VIEW_BUDGET,
    Permission.VIEW_FINANCIAL_REPORTS,
    Permission.EXPORT_REPORTS,
    Permission.ACCESS_INTELLIGENCE,
  ],

  // 7. Petugas Pencatatan (Kasir / Bookkeeper): Hanya menginput pemasukan dan draft pengeluaran
  [Role.RECORDER]: [
    Permission.CREATE_INCOME,
    Permission.CREATE_EXPENSE_DRAFT,
    Permission.VIEW_TRANSACTIONS,
    Permission.VIEW_MEMBER_FINANCE_SELF,
  ],

  // 8. Pengguna dengan akses terbatas (Anggota Jemaat): Hanya melihat data pribadi
  [Role.MEMBER]: [
    Permission.VIEW_MEMBER_FINANCE_SELF,
  ],
};

/**
 * Server-side authorization check
 */
export function hasPermission(role: Role, permission: Permission): boolean {
  const allowed = ROLE_PERMISSIONS[role];
  return allowed ? allowed.includes(permission) : false;
}

export function assertPermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`Akses Ditolak: Peran '${role}' tidak memiliki izin '${permission}'`);
  }
}

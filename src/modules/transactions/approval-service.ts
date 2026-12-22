import { Role, ApprovalStatus } from "@prisma/client";
import { Permission, hasPermission } from "@/modules/auth/rbac";

export const LIMIT_TIER1_AUTO_MAX = 500000;    // < Rp 500.000: Auto-Approved / Staf
export const LIMIT_TIER2_TREASURER_MAX = 5000000; // Rp 500.000 - Rp 5.000.000: Bendahara
// > Rp 5.000.000: Gembala Sidang / Majelis (Tier 3)

export interface ApprovalCheckResult {
  requiredStatus: ApprovalStatus;
  requiredRole: Role | "AUTO";
  canAutoPost: boolean;
  approvalMessage: string;
}

/**
 * Approval Service
 * Manages expense approval tiers, status transitions, and enforces the Two-Person Rule.
 */
export class ApprovalService {
  /**
   * Determines required approval tier based on expense amount
   */
  static evaluateExpenseTier(amount: number): ApprovalCheckResult {
    if (amount <= LIMIT_TIER1_AUTO_MAX) {
      return {
        requiredStatus: ApprovalStatus.AUTO_APPROVED,
        requiredRole: "AUTO",
        canAutoPost: true,
        approvalMessage: "Disetujui Otomatis (Tier 1 < Rp 500.000)",
      };
    }

    if (amount <= LIMIT_TIER2_TREASURER_MAX) {
      return {
        requiredStatus: ApprovalStatus.PENDING_APPROVAL,
        requiredRole: Role.TREASURER,
        canAutoPost: false,
        approvalMessage: "Memerlukan Persetujuan Bendahara (Tier 2: Rp 500rb - Rp 5jt)",
      };
    }

    return {
      requiredStatus: ApprovalStatus.PENDING_APPROVAL,
      requiredRole: Role.PASTOR,
      canAutoPost: false,
      approvalMessage: "Memerlukan Persetujuan Gembala Sidang / Majelis (Tier 3 > Rp 5jt)",
    };
  }

  /**
   * Validates whether an approver has authority to approve a transaction
   * Enforces the Two-Person Rule: Users cannot approve their own expense request!
   */
  static validateApproverAuthority(params: {
    approverUserId: string;
    approverRole: Role;
    requesterUserId: string;
    amount: number;
  }): { isAuthorized: boolean; reason?: string } {
    // 1. Two-Person Rule: Requester cannot self-approve Tier 2 / Tier 3 expenses
    if (params.amount > LIMIT_TIER1_AUTO_MAX && params.approverUserId === params.requesterUserId) {
      return {
        isAuthorized: false,
        reason: "Prinsip Pemisahan Tugas (Two-Person Rule): Pembuat transaksi tidak dapat menyetujui pengajuannya sendiri.",
      };
    }

    // 2. Super Admin can override
    if (params.approverRole === Role.SUPER_ADMIN) {
      return { isAuthorized: true };
    }

    // 3. Tier 3 (> Rp 5.000.000) requires PASTOR / Pimpinan
    if (params.amount > LIMIT_TIER2_TREASURER_MAX) {
      if (!hasPermission(params.approverRole, Permission.APPROVE_EXPENSE_TIER3)) {
        return {
          isAuthorized: false,
          reason: "Pengeluaran di atas Rp 5.000.000 (Tier 3) wajib disetujui oleh Gembala Sidang / Majelis Pimpinan.",
        };
      }
      return { isAuthorized: true };
    }

    // 4. Tier 2 (Rp 500rb - Rp 5jt) requires TREASURER or PASTOR
    if (!hasPermission(params.approverRole, Permission.APPROVE_EXPENSE_TIER2)) {
      return {
        isAuthorized: false,
        reason: "Pengeluaran Tier 2 memerlukan wewenang Bendahara atau Pimpinan Majelis.",
      };
    }

    return { isAuthorized: true };
  }
}

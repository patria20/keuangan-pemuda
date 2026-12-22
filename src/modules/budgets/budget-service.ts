/**
 * Budget Planning, Allocation & Variance Engine
 * Church Finance Intelligence Platform
 */

import { ApprovalStatus, TransactionType } from "@prisma/client";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";

export interface BudgetPlanItem {
  id: string;
  period: string; // e.g. "2026" or "2026-12"
  categoryId: string;
  categoryName: string;
  fundId: string;
  department: string;
  plannedAmount: number;
  approvedAmount: number;
  status: "DRAFT" | "PROPOSED" | "APPROVED" | "CLOSED";
  notes: string;
  createdBy: string;
  approvedBy?: string;
  createdAt: string;
}

export interface FundAllocationPolicy {
  id: string;
  fundId: string;
  fundName: string;
  targetPercentage: number;
  allocatedAmount: number;
  purpose: string;
  updatedAt: string;
}

export interface ExpensePlanSchedule {
  id: string;
  title: string;
  dueDate: string;
  categoryId: string;
  fundId: string;
  estimatedAmount: number;
  priority: "HIGH" | "MEDIUM" | "LOW";
  status: "PLANNED" | "SCHEDULED" | "DISBURSED";
}

export interface FinancialNeedRequest {
  id: string;
  requesterDepartment: string;
  title: string;
  neededByDate: string;
  estimatedAmount: number;
  urgency: "CRITICAL" | "NORMAL" | "DEFERRABLE";
  status: "SUBMITTED" | "UNDER_REVIEW" | "APPROVED_TO_BUDGET" | "DECLINED";
  justification: string;
}

const globalBudgets = globalThis as unknown as {
  __cfBudgetPlans?: BudgetPlanItem[];
  __cfFundPolicies?: FundAllocationPolicy[];
  __cfExpensePlans?: ExpensePlanSchedule[];
  __cfNeeds?: FinancialNeedRequest[];
};

const budgetPlans: BudgetPlanItem[] =
  globalBudgets.__cfBudgetPlans ?? [
    {
      id: "BDG-2026-01",
      period: "2026",
      categoryId: "CAT-HON",
      categoryName: "Honor Staf & Pelayan",
      fundId: "FND-GEN",
      department: "IBADAH",
      plannedAmount: 15000000,
      approvedAmount: 15000000,
      status: "APPROVED",
      notes: "Anggaran honorarium pembicara & pelayan firman periode berjalan",
      createdBy: "Bendahara Jemaat",
      approvedBy: "Pdt. Hendra Susanto",
      createdAt: "2026-01-05T08:00:00.000Z",
    },
    {
      id: "BDG-2026-02",
      period: "2026",
      categoryId: "CAT-UTL",
      categoryName: "Utilitas (Listrik, Air, Internet)",
      fundId: "FND-OPS",
      department: "UMUM",
      plannedAmount: 6000000,
      approvedAmount: 6000000,
      status: "APPROVED",
      notes: "Tagihan rutin listrik PLN, air PAM, dan internet gereja",
      createdBy: "Bendahara Jemaat",
      approvedBy: "Pdt. Hendra Susanto",
      createdAt: "2026-01-05T08:00:00.000Z",
    },
    {
      id: "BDG-2026-03",
      period: "2026",
      categoryId: "CAT-ATK",
      categoryName: "Alat Tulis & Keperluan Kantor",
      fundId: "FND-OPS",
      department: "SEKRETARIAT",
      plannedAmount: 2500000,
      approvedAmount: 2500000,
      status: "APPROVED",
      notes: "ATK sekretariat dan pencetakan warta jemaat",
      createdBy: "Wakil Bendahara",
      approvedBy: "Bendahara Jemaat",
      createdAt: "2026-01-05T08:00:00.000Z",
    },
    {
      id: "BDG-2026-04",
      period: "2026",
      categoryId: "CAT-SND",
      categoryName: "Peralatan Sound & Multimedia",
      fundId: "FND-OPS",
      department: "MULTIMEDIA",
      plannedAmount: 10000000,
      approvedAmount: 10000000,
      status: "APPROVED",
      notes: "Peremajaan mixer audio & kamera livestreaming",
      createdBy: "Komisi Multimedia",
      approvedBy: "Pdt. Hendra Susanto",
      createdAt: "2026-02-01T08:00:00.000Z",
    },
    {
      id: "BDG-2026-05",
      period: "2026",
      categoryId: "CAT-EXP-DIA",
      categoryName: "Bantuan Diakonia Jemaat",
      fundId: "FND-DIA",
      department: "DIAKONIA",
      plannedAmount: 12000000,
      approvedAmount: 12000000,
      status: "APPROVED",
      notes: "Santunan warga sakit, duka cita, dan paket sembako",
      createdBy: "Komisi Diakonia",
      approvedBy: "Pdt. Hendra Susanto",
      createdAt: "2026-01-05T08:00:00.000Z",
    },
    {
      id: "BDG-2026-06",
      period: "2026",
      categoryId: "CAT-RNV",
      categoryName: "Renovasi & Pemeliharaan Gedung",
      fundId: "FND-BLD",
      department: "PEMBANGUNAN",
      plannedAmount: 45000000,
      approvedAmount: 45000000,
      status: "APPROVED",
      notes: "Renovasi atap aula dan pengecatan gedung lantai 2",
      createdBy: "Panitia Pembangunan",
      approvedBy: "Pdt. Hendra Susanto",
      createdAt: "2026-01-10T08:00:00.000Z",
    },
  ];

const fundPolicies: FundAllocationPolicy[] =
  globalBudgets.__cfFundPolicies ?? [
    {
      id: "POL-01",
      fundId: "FND-GEN",
      fundName: "Dana Umum / Operasional",
      targetPercentage: 55,
      allocatedAmount: 40000000,
      purpose: "Operasional ibadah mingguan, gaji/honor staf, dan sekretariat",
      updatedAt: "2026-12-01",
    },
    {
      id: "POL-02",
      fundId: "FND-BLD",
      fundName: "Dana Pembangunan",
      targetPercentage: 25,
      allocatedAmount: 85000000,
      purpose: "Perluasan gedung gereja dan renovasi ruang sekolah minggu",
      updatedAt: "2026-12-01",
    },
    {
      id: "POL-03",
      fundId: "FND-DIA",
      fundName: "Dana Diakonia",
      targetPercentage: 10,
      allocatedAmount: 10000000,
      purpose: "Bantuan jemaat rawat inap, duka cita, dan aksi sosial",
      updatedAt: "2026-12-01",
    },
    {
      id: "POL-04",
      fundId: "FND-MIS",
      fundName: "Dana Misi",
      targetPercentage: 10,
      allocatedAmount: 15000000,
      purpose: "Dukungan pos penginjilan dan mitra misi",
      updatedAt: "2026-12-01",
    },
  ];

const expensePlans: ExpensePlanSchedule[] =
  globalBudgets.__cfExpensePlans ?? [
    {
      id: "EXP-PLN-01",
      title: "Pembayaran Tagihan PLN, Air & Internet Desember 2026",
      dueDate: "2026-12-20",
      categoryId: "CAT-UTL",
      fundId: "FND-OPS",
      estimatedAmount: 4500000,
      priority: "HIGH",
      status: "SCHEDULED",
    },
    {
      id: "EXP-PLN-02",
      title: "Tunjangan Natal & Akhir Tahun Staf Gereja",
      dueDate: "2026-12-22",
      categoryId: "CAT-HON",
      fundId: "FND-GEN",
      estimatedAmount: 12000000,
      priority: "HIGH",
      status: "PLANNED",
    },
    {
      id: "EXP-PLN-03",
      title: "Paket Diakonia Natal Jemaat Prasejahtera",
      dueDate: "2026-12-24",
      categoryId: "CAT-EXP-DIA",
      fundId: "FND-DIA",
      estimatedAmount: 6500000,
      priority: "MEDIUM",
      status: "SCHEDULED",
    },
  ];

const needsRequests: FinancialNeedRequest[] =
  globalBudgets.__cfNeeds ?? [
    {
      id: "NEED-01",
      requesterDepartment: "MULTIMEDIA",
      title: "Penggantian UPS Ruang Kontrol Audio-Visual",
      neededByDate: "2027-01-15",
      estimatedAmount: 4800000,
      urgency: "CRITICAL",
      status: "UNDER_REVIEW",
      justification: "UPS lama sering drop saat pergantian genset ibadah Minggu.",
    },
    {
      id: "NEED-02",
      requesterDepartment: "SEKOLAH MINGGU",
      title: "Pengadaan Alat Peraga & Kursi Anak Kelas Balita",
      neededByDate: "2027-02-01",
      estimatedAmount: 3200000,
      urgency: "NORMAL",
      status: "SUBMITTED",
      justification: "Penambahan 18 anak terdaftar pada triwulan IV.",
    },
  ];

globalBudgets.__cfBudgetPlans = budgetPlans;
globalBudgets.__cfFundPolicies = fundPolicies;
globalBudgets.__cfExpensePlans = expensePlans;
globalBudgets.__cfNeeds = needsRequests;

export class BudgetService {
  static getAllBudgets(): BudgetPlanItem[] {
    return [...budgetPlans];
  }

  static getBudgetsWithRealization() {
    TransactionService.ensureDemoLedgerSeeded();
    const allTx = TransactionService.getTransactions({}, 1, 999999).data;

    return budgetPlans.map((b) => {
      const actual = allTx
        .filter(
          (t) =>
            t.txType === TransactionType.EXPENSE &&
            t.categoryId === b.categoryId &&
            !t.isReversed &&
            !t.reversalTxId &&
            (t.approvalStatus === ApprovalStatus.APPROVED ||
              t.approvalStatus === ApprovalStatus.AUTO_APPROVED)
        )
        .reduce((s, t) => s + t.amount, 0);

      const pendingCommitted = allTx
        .filter(
          (t) =>
            t.txType === TransactionType.EXPENSE &&
            t.categoryId === b.categoryId &&
            !t.isReversed &&
            t.approvalStatus === ApprovalStatus.PENDING_APPROVAL
        )
        .reduce((s, t) => s + t.amount, 0);

      const remaining = b.approvedAmount - actual;
      const pct = b.approvedAmount > 0 ? Math.round((actual / b.approvedAmount) * 1000) / 10 : 0;

      return {
        ...b,
        actualAmount: actual,
        committedAmount: pendingCommitted,
        remainingAmount: remaining,
        utilizationPercentage: pct,
      };
    });
  }

  static createBudget(input: {
    period: string;
    categoryId: string;
    categoryName: string;
    fundId: string;
    department: string;
    plannedAmount: number;
    notes: string;
    createdBy: string;
  }): BudgetPlanItem {
    const item: BudgetPlanItem = {
      id: `BDG-${Date.now().toString(36).toUpperCase()}`,
      period: input.period,
      categoryId: input.categoryId,
      categoryName: input.categoryName,
      fundId: input.fundId,
      department: input.department || "UMUM",
      plannedAmount: input.plannedAmount,
      approvedAmount: input.plannedAmount,
      status: "PROPOSED",
      notes: input.notes,
      createdBy: input.createdBy,
      createdAt: new Date().toISOString(),
    };
    budgetPlans.unshift(item);
    return item;
  }

  static approveBudget(id: string, approverName: string): BudgetPlanItem {
    const b = budgetPlans.find((item) => item.id === id);
    if (!b) throw new Error(`Anggaran '${id}' tidak ditemukan.`);
    b.status = "APPROVED";
    b.approvedBy = approverName;
    b.approvedAmount = b.plannedAmount;
    return b;
  }

  static getFundPolicies(): FundAllocationPolicy[] {
    return [...fundPolicies];
  }

  static upsertFundPolicy(input: Omit<FundAllocationPolicy, "updatedAt">): FundAllocationPolicy {
    const idx = fundPolicies.findIndex((p) => p.fundId === input.fundId);
    const updated: FundAllocationPolicy = {
      ...input,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    if (idx >= 0) {
      fundPolicies[idx] = updated;
    } else {
      fundPolicies.push(updated);
    }
    const fund = CashBankService.getFundById(input.fundId);
    if (fund) {
      fund.allocatedAmount = input.allocatedAmount;
    }
    return updated;
  }

  static getExpensePlans(): ExpensePlanSchedule[] {
    return [...expensePlans];
  }

  static addExpensePlan(input: Omit<ExpensePlanSchedule, "id" | "status">): ExpensePlanSchedule {
    const item: ExpensePlanSchedule = {
      ...input,
      id: `EXP-PLN-${Date.now().toString(36).toUpperCase()}`,
      status: "PLANNED",
    };
    expensePlans.unshift(item);
    return item;
  }

  static getFinancialNeeds(): FinancialNeedRequest[] {
    return [...needsRequests];
  }

  static addFinancialNeed(
    input: Omit<FinancialNeedRequest, "id" | "status">
  ): FinancialNeedRequest {
    const item: FinancialNeedRequest = {
      ...input,
      id: `NEED-${Date.now().toString(36).toUpperCase()}`,
      status: "SUBMITTED",
    };
    needsRequests.unshift(item);
    return item;
  }

  static updateNeedStatus(
    id: string,
    status: FinancialNeedRequest["status"]
  ): FinancialNeedRequest {
    const found = needsRequests.find((n) => n.id === id);
    if (!found) throw new Error(`Kebutuhan '${id}' tidak ditemukan.`);
    found.status = status;
    return found;
  }
}

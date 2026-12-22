/**
 * Member Finance & Custodial Savings Service (Group D)
 * Enforces Golden Rule: Member Savings = Liability (Account 2101 / 2103), NEVER Church Revenue (4xxx).
 */

import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";

export interface ChurchMember {
  id: string;
  memberCode: string;
  fullName: string;
  wilayah: string;
  phoneNumber: string;
  email: string;
  commission: "UMUM" | "PEMUDA" | "WANITA" | "PRIA" | "LANSIA";
  isActive: boolean;
  savingsBalance: number;
  duesBalance: number;
  joinedAt: string;
}

export interface MemberObligation {
  id: string;
  memberId: string;
  memberName: string;
  title: string;
  obligationType: "IKRAR_PEMBANGUNAN" | "IURAN_PEMUDA" | "ZIARAH" | "DANA_SOSIAL";
  targetAmount: number;
  paidAmount: number;
  dueDate: string;
  status: "BELUM_LUNAS" | "SEBAGIAN" | "LUNAS";
}

export interface MemberPaymentMutation {
  id: string;
  txId: string;
  txDate: string;
  memberId: string;
  memberName: string;
  kind: "SAVINGS_DEPOSIT" | "SAVINGS_WITHDRAWAL" | "YOUTH_DUES" | "TITHING_OFFERING";
  accountCode: string;
  amount: number;
  cashBankId: string;
  description: string;
  createdBy: string;
}

const globalMembers = globalThis as unknown as {
  __cfMembersMap?: Map<string, ChurchMember>;
  __cfMemberObligations?: MemberObligation[];
  __cfMemberHistory?: MemberPaymentMutation[];
};

const membersMap: Map<string, ChurchMember> =
  globalMembers.__cfMembersMap ??
  new Map([
    [
      "MBR-001",
      {
        id: "MBR-001",
        memberCode: "JMT-2021-001",
        fullName: "Yohanes Santoso",
        wilayah: "Wilayah Barat",
        phoneNumber: "0812-8801-1122",
        email: "yohanes.s@jemaat.local",
        commission: "PRIA",
        isActive: true,
        savingsBalance: 8500000,
        duesBalance: 0,
        joinedAt: "2021-03-14",
      },
    ],
    [
      "MBR-002",
      {
        id: "MBR-002",
        memberCode: "JMT-2022-014",
        fullName: "Maria Magdalena Putri",
        wilayah: "Wilayah Tengah",
        phoneNumber: "0813-4421-9087",
        email: "maria.p@jemaat.local",
        commission: "PEMUDA",
        isActive: true,
        savingsBalance: 3500000,
        duesBalance: 450000,
        joinedAt: "2022-07-02",
      },
    ],
    [
      "MBR-003",
      {
        id: "MBR-003",
        memberCode: "JMT-2020-008",
        fullName: "Andreas Wijaya",
        wilayah: "Wilayah Timur",
        phoneNumber: "0811-7765-3310",
        email: "andreas.w@jemaat.local",
        commission: "PEMUDA",
        isActive: true,
        savingsBalance: 2500000,
        duesBalance: 600000,
        joinedAt: "2020-11-19",
      },
    ],
    [
      "MBR-004",
      {
        id: "MBR-004",
        memberCode: "JMT-2019-004",
        fullName: "Debora Kusuma",
        wilayah: "Wilayah Selatan",
        phoneNumber: "0815-9902-4411",
        email: "debora.k@jemaat.local",
        commission: "WANITA",
        isActive: true,
        savingsBalance: 0,
        duesBalance: 0,
        joinedAt: "2019-05-10",
      },
    ],
  ]);

const obligations: MemberObligation[] =
  globalMembers.__cfMemberObligations ?? [
    {
      id: "OBL-001",
      memberId: "MBR-001",
      memberName: "Yohanes Santoso",
      title: "Janji Iman Pembangunan Gedung Tahap II",
      obligationType: "IKRAR_PEMBANGUNAN",
      targetAmount: 10000000,
      paidAmount: 6000000,
      dueDate: "2027-06-30",
      status: "SEBAGIAN",
    },
    {
      id: "OBL-002",
      memberId: "MBR-002",
      memberName: "Maria Magdalena Putri",
      title: "Iuran Tahunan Komisi Pemuda 2026",
      obligationType: "IURAN_PEMUDA",
      targetAmount: 600000,
      paidAmount: 450000,
      dueDate: "2026-12-31",
      status: "SEBAGIAN",
    },
    {
      id: "OBL-003",
      memberId: "MBR-003",
      memberName: "Andreas Wijaya",
      title: "Iuran Tahunan Komisi Pemuda 2026",
      obligationType: "IURAN_PEMUDA",
      targetAmount: 600000,
      paidAmount: 600000,
      dueDate: "2026-12-31",
      status: "LUNAS",
    },
  ];

const history: MemberPaymentMutation[] =
  globalMembers.__cfMemberHistory ?? [
    {
      id: "MUT-001",
      txId: "TX-2026-000011",
      txDate: "2026-12-05",
      memberId: "MBR-001",
      memberName: "Yohanes Santoso",
      kind: "SAVINGS_DEPOSIT",
      accountCode: "2101",
      amount: 2500000,
      cashBankId: "CB-CASH-01",
      description: "Setoran Tabungan Natal & Ziarah Anggota",
      createdBy: "USR-RECORDER-01",
    },
  ];

globalMembers.__cfMembersMap = membersMap;
globalMembers.__cfMemberObligations = obligations;
globalMembers.__cfMemberHistory = history;

export class MemberService {
  static listMembers(): ChurchMember[] {
    return Array.from(membersMap.values());
  }

  static createMember(input: {
    fullName: string;
    wilayah: string;
    phoneNumber: string;
    email: string;
    commission: ChurchMember["commission"];
  }): ChurchMember {
    const num = membersMap.size + 1;
    const id = `MBR-${String(num).padStart(3, "0")}`;
    const rec: ChurchMember = {
      id,
      memberCode: `JMT-${new Date().getFullYear()}-${String(num).padStart(3, "0")}`,
      fullName: input.fullName.trim(),
      wilayah: input.wilayah.trim() || "Wilayah Pusat",
      phoneNumber: input.phoneNumber.trim(),
      email: input.email.trim(),
      commission: input.commission,
      isActive: true,
      savingsBalance: 0,
      duesBalance: 0,
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    membersMap.set(id, rec);
    return rec;
  }

  static listObligations(): MemberObligation[] {
    return [...obligations];
  }

  static createObligation(input: {
    memberId: string;
    title: string;
    obligationType: MemberObligation["obligationType"];
    targetAmount: number;
    dueDate: string;
  }): MemberObligation {
    const member = membersMap.get(input.memberId);
    if (!member) throw new Error(`Anggota '${input.memberId}' tidak ditemukan.`);
    const ob: MemberObligation = {
      id: `OBL-${Date.now().toString(36).toUpperCase()}`,
      memberId: member.id,
      memberName: member.fullName,
      title: input.title,
      obligationType: input.obligationType,
      targetAmount: input.targetAmount,
      paidAmount: 0,
      dueDate: input.dueDate,
      status: "BELUM_LUNAS",
    };
    obligations.unshift(ob);
    return ob;
  }

  static listHistory(): MemberPaymentMutation[] {
    return [...history].sort((a, b) => b.txDate.localeCompare(a.txDate));
  }

  static recordSavingsOrDuesMutation(
    input: {
      memberId: string;
      kind: "SAVINGS_DEPOSIT" | "SAVINGS_WITHDRAWAL" | "YOUTH_DUES";
      amount: number;
      cashBankId: string;
      txDate: string;
      description: string;
      obligationId?: string;
    },
    actorUserId: string
  ): MemberPaymentMutation {
    TransactionService.ensureDemoLedgerSeeded();
    const member = membersMap.get(input.memberId);
    if (!member) throw new Error(`Anggota '${input.memberId}' tidak ditemukan.`);
    if (input.amount <= 0) throw new Error("Nominal mutasi wajib lebih dari Rp 0.");

    if (input.kind === "SAVINGS_WITHDRAWAL" && member.savingsBalance < input.amount) {
      throw new Error(
        `Saldo tabungan anggota ${member.fullName} (Rp ${member.savingsBalance.toLocaleString("id-ID")}) tidak mencukupi untuk penarikan Rp ${input.amount.toLocaleString("id-ID")}.`
      );
    }

    const cb = CashBankService.getAccountById(input.cashBankId);
    if (!cb) throw new Error("Rekening kas/bank tidak ditemukan.");
    if (input.kind === "SAVINGS_WITHDRAWAL" && cb.currentBalance < input.amount) {
      throw new Error(`Likuiditas ${cb.bankName} tidak mencukupi untuk pencairan tabungan.`);
    }

    const liabilityCode = input.kind === "YOUTH_DUES" ? "2103" : "2101";
    const direction = input.kind === "SAVINGS_WITHDRAWAL" ? "WITHDRAWAL" : "DEPOSIT";

    const tx = TransactionService.recordCustodialSavings(
      {
        txDate: input.txDate,
        memberId: member.id,
        memberName: member.fullName,
        direction,
        amount: input.amount,
        cashBankId: input.cashBankId,
        liabilityCode,
        description: input.description,
        idempotencyKey: `MBR-${input.memberId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      },
      actorUserId
    );
    TransactionService.syncBalancesForPostedRecord(tx);

    if (input.kind === "SAVINGS_DEPOSIT") {
      member.savingsBalance += input.amount;
    } else if (input.kind === "SAVINGS_WITHDRAWAL") {
      member.savingsBalance -= input.amount;
    } else {
      member.duesBalance += input.amount;
    }
    membersMap.set(member.id, member);

    if (input.obligationId) {
      const ob = obligations.find((o) => o.id === input.obligationId);
      if (ob) {
        ob.paidAmount += input.amount;
        ob.status =
          ob.paidAmount >= ob.targetAmount
            ? "LUNAS"
            : ob.paidAmount > 0
            ? "SEBAGIAN"
            : "BELUM_LUNAS";
      }
    }

    const mut: MemberPaymentMutation = {
      id: `MUT-${Date.now().toString(36).toUpperCase()}`,
      txId: tx.id,
      txDate: input.txDate,
      memberId: member.id,
      memberName: member.fullName,
      kind: input.kind,
      accountCode: liabilityCode,
      amount: input.amount,
      cashBankId: input.cashBankId,
      description: input.description,
      createdBy: actorUserId,
    };
    history.unshift(mut);
    return mut;
  }
}

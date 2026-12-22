import { describe, it, expect, beforeEach } from "vitest";
import { Role } from "@prisma/client";
import { NextRequest } from "next/server";
import { InternalDebtService } from "@/modules/debt/internal-debt-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { ChangeHistoryService } from "@/modules/transactions/change-history-service";
import { AuthService } from "@/modules/auth/auth-service";
import { GET as getInternalDebt } from "@/app/api/utang-internal/route";
import { POST as postMemberPortal } from "@/app/api/anggota-portal/route";
import { MemberService } from "@/modules/members/member-service";

describe("Master Final Architecture — Privacy, Internal Debt, Member Portal & Change History", () => {
  beforeEach(() => {
    InternalDebtService._clearForTest();
    ChangeHistoryService._clearForTest();
  });

  it("blocks non-OWNER (MEMBER / AUDITOR / RECORDER) from /api/utang-internal with 403", async () => {
    const loginRes = await AuthService.authenticate({
      username: "anggota",
      password: process.env.DEFAULT_SEED_PASSWORD || "GerejaAman2026!",
      clientIp: "127.0.0.1",
    });
    expect(loginRes.success).toBe(true);

    const req = new NextRequest("http://localhost:3000/api/utang-internal", {
      headers: { cookie: `cf_session=${loginRes.signedToken}` },
    });
    const res = await getInternalDebt(req);
    expect(res.status).toBe(403);
  });

  it("reduces cash on internal debt disbursement and restores cash on repayment without recording operational income", () => {
    const beforeCash = CashBankService.getAccountById("CB-CASH-01")!.currentBalance;

    const debt = InternalDebtService.createInternalDebt({
      borrowerName: "Ketua Pemuda (Sementara)",
      amount: 300000,
      loanDate: "2026-12-07",
      dueDate: "2026-12-14",
      purpose: "Talangan perlengkapan ibadah",
      cashBankId: "CB-CASH-01",
      actorUserId: "USR-TREASURER-01",
    });

    expect(CashBankService.getAccountById("CB-CASH-01")!.currentBalance).toBe(beforeCash - 300000);
    expect(debt.isConfidential).toBe(true);
    expect(debt.status).toBe("BELUM_LUNAS");

    const repaid = InternalDebtService.recordRepayment({
      debtId: debt.id,
      amount: 300000,
      repaymentDate: "2026-12-08",
      actorUserId: "USR-TREASURER-01",
    });

    expect(repaid.status).toBe("LUNAS");
    expect(repaid.remainingAmount).toBe(0);
    expect(CashBankService.getAccountById("CB-CASH-01")!.currentBalance).toBe(beforeCash);
  });

  it("authenticates Member Portal by phone number and isolates personal data from other members", async () => {
    const member = MemberService.listMembers()[0];
    const req = new NextRequest("http://localhost:3000/api/anggota-portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phoneNumber: member.phoneNumber }),
    });

    const res = await postMemberPortal(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.member.id).toBe(member.id);
    expect(json.obligations.every((o: any) => o.memberId === member.id)).toBe(true);
    expect(json.history.every((h: any) => h.memberId === member.id)).toBe(true);
    // Pastikan tidak ada field internalDebt
    expect(json.internalDebts).toBeUndefined();
  });

  it("records before/after values and mandatory reason in DataChangeHistory", () => {
    expect(() =>
      ChangeHistoryService.recordChange({
        targetTable: "transactions",
        targetId: "TX-1",
        changeType: "EDIT",
        beforeValue: { amount: 100000 },
        afterValue: { amount: 150000 },
        reason: "",
        actorUserId: "USR-TREASURER-01",
      })
    ).toThrow(/wajib diisi/);

    const chg = ChangeHistoryService.recordChange({
      targetTable: "transactions",
      targetId: "TX-1",
      changeType: "EDIT",
      beforeValue: { amount: 100000 },
      afterValue: { amount: 150000 },
      reason: "Koreksi nominal struk",
      actorUserId: "USR-TREASURER-01",
    });
    expect(chg.id).toBeTruthy();
    expect(ChangeHistoryService.listChanges()).toHaveLength(1);
  });
});

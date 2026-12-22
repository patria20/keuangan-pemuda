import { NextRequest, NextResponse } from "next/server";
import { hasPermission, Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { MemberService } from "@/modules/members/member-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { ReportingService } from "@/modules/reports/reporting-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.VIEW_MEMBER_FINANCE_SELF);
    const canManageAll = hasPermission(session.role, Permission.MANAGE_MEMBER_SAVINGS);

    const allMembers = MemberService.listMembers();
    const allObligations = MemberService.listObligations();
    const allHistory = MemberService.listHistory();

    if (canManageAll) {
      return NextResponse.json({
        success: true,
        members: allMembers,
        obligations: allObligations,
        history: allHistory,
        accounts: CashBankService.getAllAccounts(),
      });
    }

    // Pembatasan kepemilikan: hanya tampilkan data milik pengguna sendiri
    const ownMembers = allMembers.filter(
      (m) =>
        m.id === session.userId ||
        m.fullName.toLowerCase() === session.fullName.toLowerCase()
    );
    const ownMemberIds = new Set(ownMembers.map((m) => m.id));

    return NextResponse.json({
      success: true,
      members: ownMembers,
      obligations: allObligations.filter((o) => ownMemberIds.has(o.memberId)),
      history: allHistory.filter((h) => ownMemberIds.has(h.memberId)),
      accounts: [],
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat data anggota.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.MANAGE_MEMBER_SAVINGS);
    const body = await req.json();
    const action = body.action as string;

    if (action === "CREATE_MEMBER") {
      const m = MemberService.createMember({
        fullName: body.fullName,
        wilayah: body.wilayah || "Wilayah Pusat",
        phoneNumber: body.phoneNumber || "-",
        email: body.email || "",
        commission: body.commission || "UMUM",
      });
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "CREATE_MEMBER",
        targetTable: "members",
        targetId: m.id,
        executionStatus: "SUCCESS",
        summary: `Anggota jemaat baru ditambahkan: ${m.fullName} (${m.memberCode})`,
      });
      return NextResponse.json({ success: true, data: m }, { status: 201 });
    }

    if (action === "MUTATE_SAVINGS" || action === "PAY_DUES") {
      const mut = MemberService.recordSavingsOrDuesMutation(
        {
          memberId: body.memberId,
          kind:
            action === "PAY_DUES"
              ? "YOUTH_DUES"
              : body.direction === "WITHDRAWAL"
              ? "SAVINGS_WITHDRAWAL"
              : "SAVINGS_DEPOSIT",
          amount: Number(body.amount || 0),
          cashBankId: body.cashBankId || "CB-CASH-01",
          txDate: body.txDate || new Date().toISOString().slice(0, 10),
          description: body.description || "Mutasi keuangan anggota",
          obligationId: body.obligationId,
        },
        session.userId
      );
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: mut.kind,
        targetTable: "transactions",
        targetId: mut.txId,
        executionStatus: "SUCCESS",
        summary: `${mut.kind} untuk ${mut.memberName} (Akun Liabilitas ${mut.accountCode}): Rp ${mut.amount.toLocaleString("id-ID")}`,
      });
      return NextResponse.json({ success: true, data: mut }, { status: 201 });
    }

    if (action === "CREATE_OBLIGATION") {
      const ob = MemberService.createObligation({
        memberId: body.memberId,
        title: body.title,
        obligationType: body.obligationType || "IKRAR_PEMBANGUNAN",
        targetAmount: Number(body.targetAmount || 0),
        dueDate: body.dueDate || "2027-06-30",
      });
      return NextResponse.json({ success: true, data: ob }, { status: 201 });
    }

    return NextResponse.json({ success: false, error: "Aksi anggota tidak dikenali." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses aksi anggota.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

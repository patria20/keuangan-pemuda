import { NextRequest, NextResponse } from "next/server";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { BudgetService } from "@/modules/budgets/budget-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { MasterDataService } from "@/modules/finance/master-data";
import { ReportingService } from "@/modules/reports/reporting-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_BUDGET);
    return NextResponse.json({
      success: true,
      budgets: BudgetService.getBudgetsWithRealization(),
      policies: BudgetService.getFundPolicies(),
      expensePlans: BudgetService.getExpensePlans(),
      needs: BudgetService.getFinancialNeeds(),
      funds: CashBankService.getAllFunds(),
      categories: MasterDataService.getCategories("EXPENSE"),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat data perencanaan.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as string;

    if (action === "CREATE_BUDGET") {
      const session = authorizeApiRequest(req, Permission.MANAGE_BUDGET);
      const cat = MasterDataService.getCategoryById(body.categoryId);
      const created = BudgetService.createBudget({
        period: body.period || "2026",
        categoryId: body.categoryId,
        categoryName: cat?.name || body.categoryName || body.categoryId,
        fundId: body.fundId || "FND-GEN",
        department: body.department || "UMUM",
        plannedAmount: Number(body.plannedAmount || 0),
        notes: body.notes || "",
        createdBy: session.fullName,
      });
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "CREATE_BUDGET",
        targetTable: "budgets",
        targetId: created.id,
        executionStatus: "SUCCESS",
        summary: `Usulan anggaran dibuat: ${created.categoryName} (Rp ${created.plannedAmount.toLocaleString("id-ID")})`,
      });
      return NextResponse.json({ success: true, data: created }, { status: 201 });
    }

    if (action === "APPROVE_BUDGET") {
      const session = authorizeApiRequest(req, Permission.APPROVE_BUDGET);
      const updated = BudgetService.approveBudget(body.budgetId, session.fullName);
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "APPROVE_BUDGET",
        targetTable: "budgets",
        targetId: updated.id,
        executionStatus: "SUCCESS",
        summary: `Anggaran disahkan: ${updated.categoryName} sebesar Rp ${updated.approvedAmount.toLocaleString("id-ID")}`,
      });
      return NextResponse.json({ success: true, data: updated });
    }

    if (action === "UPDATE_ALLOCATION") {
      const session = authorizeApiRequest(req, Permission.MANAGE_BUDGET);
      const pol = BudgetService.upsertFundPolicy({
        id: body.id || `POL-${body.fundId}`,
        fundId: body.fundId,
        fundName: body.fundName,
        targetPercentage: Number(body.targetPercentage || 0),
        allocatedAmount: Number(body.allocatedAmount || 0),
        purpose: body.purpose || "",
      });
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "UPDATE_FUND_ALLOCATION",
        targetTable: "funds",
        targetId: pol.fundId,
        executionStatus: "SUCCESS",
        summary: `Alokasi dana ${pol.fundName} diperbarui menjadi ${pol.targetPercentage}%`,
      });
      return NextResponse.json({ success: true, data: pol });
    }

    if (action === "ADD_EXPENSE_PLAN") {
      authorizeApiRequest(req, Permission.MANAGE_BUDGET);
      const item = BudgetService.addExpensePlan({
        title: body.title,
        dueDate: body.dueDate,
        categoryId: body.categoryId || "CAT-UTL",
        fundId: body.fundId || "FND-GEN",
        estimatedAmount: Number(body.estimatedAmount || 0),
        priority: body.priority || "MEDIUM",
      });
      return NextResponse.json({ success: true, data: item }, { status: 201 });
    }

    if (action === "ADD_NEED") {
      authorizeApiRequest(req, Permission.VIEW_BUDGET);
      const need = BudgetService.addFinancialNeed({
        requesterDepartment: body.requesterDepartment || "KOMISI",
        title: body.title,
        neededByDate: body.neededByDate,
        estimatedAmount: Number(body.estimatedAmount || 0),
        urgency: body.urgency || "NORMAL",
        justification: body.justification || "",
      });
      return NextResponse.json({ success: true, data: need }, { status: 201 });
    }

    if (action === "UPDATE_NEED_STATUS") {
      authorizeApiRequest(req, Permission.APPROVE_BUDGET);
      const updated = BudgetService.updateNeedStatus(body.id, body.status);
      return NextResponse.json({ success: true, data: updated });
    }

    return NextResponse.json({ success: false, error: "Aksi perencanaan tidak valid." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses perencanaan.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

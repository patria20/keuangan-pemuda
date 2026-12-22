import { NextRequest, NextResponse } from "next/server";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { SimulationEngine } from "@/modules/intelligence/simulation-engine";
import { AnalyticsEngine } from "@/modules/intelligence/analytics-engine";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.ACCESS_INTELLIGENCE);
    const { searchParams } = new URL(req.url);
    const section = searchParams.get("section") || "overview";

    if (section === "health") {
      return NextResponse.json({
        success: true,
        data: AnalyticsEngine.computeHealthReport(),
      });
    }

    if (section === "forecast") {
      const horizon = (Number(searchParams.get("horizon")) || 6) as 3 | 6 | 12;
      return NextResponse.json({
        success: true,
        data: AnalyticsEngine.generateForecast(horizon === 3 || horizon === 12 ? horizon : 6),
      });
    }

    if (section === "anomalies") {
      return NextResponse.json({
        success: true,
        data: AnalyticsEngine.detectAnomalies(),
      });
    }

    if (section === "scenarios") {
      return NextResponse.json({
        success: true,
        data: SimulationEngine.listScenarios(),
        baseline: SimulationEngine.getBaseline(),
      });
    }

    return NextResponse.json({
      success: true,
      baseline: SimulationEngine.getBaseline(),
      health: AnalyticsEngine.computeHealthReport(),
      forecast: AnalyticsEngine.generateForecast(6),
      anomalies: AnalyticsEngine.detectAnomalies(),
      scenarios: SimulationEngine.listScenarios(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat intelijen finansial.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.ACCESS_INTELLIGENCE);
    const body = await req.json();

    if (body.action === "SIMULATE") {
      const scenario = SimulationEngine.runSimulation(
        {
          name: body.name || "Simulasi Kustom",
          description: body.description || "Analisis dampak kebijakan keuangan",
          horizonMonths: Number(body.horizonMonths || 6),
          incomeChangePct: Number(body.incomeChangePct || 0),
          expenseChangePct: Number(body.expenseChangePct || 0),
          extraCapitalOutflow: Number(body.extraCapitalOutflow || 0),
          extraMonthlyMinistryCost: Number(body.extraMonthlyMinistryCost || 0),
          reserveFundUsage: Number(body.reserveFundUsage || 0),
          budgetReductionPct: Number(body.budgetReductionPct || 0),
        },
        session.userId,
        body.save !== false
      );
      return NextResponse.json({ success: true, data: scenario }, { status: 201 });
    }

    if (body.action === "ASK_AI") {
      const answer = await AnalyticsEngine.askAdvisor(body.question || "");
      return NextResponse.json({ success: true, data: answer });
    }

    return NextResponse.json({ success: false, error: "Aksi intelijen tidak valid." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal mengeksekusi analisis intelijen.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

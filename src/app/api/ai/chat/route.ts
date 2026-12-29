import { NextRequest, NextResponse } from "next/server";
import { authorizeOwnerRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { AIOrchestrator } from "@/modules/ai/ai-orchestrator";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    authorizeOwnerRequest(req);
    const body = await req.json();
    const question = String(body.question || "").trim();

    if (!question) {
      return NextResponse.json(
        { success: false, error: "Pertanyaan tidak boleh kosong." },
        { status: 400 }
      );
    }

    const result = AIOrchestrator.ask(question);
    return NextResponse.json({ success: true, data: result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Akses ditolak.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}

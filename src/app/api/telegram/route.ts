import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { TelegramAuthService } from "@/modules/telegram/telegram-auth";
import { TelegramBotService } from "@/modules/telegram/telegram-bot-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_AUDIT_LOGS);
    return NextResponse.json({
      success: true,
      authorizedUsers: TelegramAuthService.listAuthorizedUsers(),
      drafts: TelegramBotService.listDrafts(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat data Telegram Bot.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.MANAGE_SYSTEM);
    const body = await req.json();

    if (body.action === "REGISTER_USER") {
      const user = TelegramAuthService.registerUser({
        telegramUserId: body.telegramUserId,
        username: body.username,
        fullName: body.fullName,
        mappedUserId: body.mappedUserId || "USR-TREASURER-01",
        role: (body.role as Role) || Role.TREASURER,
      });
      return NextResponse.json({ success: true, data: user }, { status: 201 });
    }

    if (body.action === "SIMULATE_MESSAGE") {
      const reply = await TelegramBotService.handleIncomingMessage({
        telegramUserId: body.telegramUserId,
        text: body.text,
        ocrText: body.ocrText,
        caption: body.caption,
        receiptUrl: body.receiptUrl,
      });
      return NextResponse.json({ success: true, data: reply });
    }

    if (body.action === "DRAFT_ACTION") {
      const reply = await TelegramBotService.handleAction({
        telegramUserId: body.telegramUserId,
        action: body.draftAction,
        draftId: body.draftId,
        correction: body.correction,
      });
      return NextResponse.json({ success: true, data: reply });
    }

    return NextResponse.json({ success: false, error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses aksi Telegram.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}

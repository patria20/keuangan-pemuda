import { NextRequest, NextResponse } from "next/server";
import { TelegramAuthService } from "@/modules/telegram/telegram-auth";
import { TelegramBotService } from "@/modules/telegram/telegram-bot-service";
import { TelegramApiClient } from "@/modules/telegram/telegram-api-client";

export const dynamic = "force-dynamic";

// In-process deduplication fallback for webhook update_id replay protection
// (When PostgreSQL is online, TelegramRepository.registerUpdateOnce persists this across restarts.)
const globalWebhook = globalThis as unknown as {
  __cfProcessedTelegramUpdates?: Set<string>;
};
const processedUpdates = globalWebhook.__cfProcessedTelegramUpdates ?? new Set<string>();
globalWebhook.__cfProcessedTelegramUpdates = processedUpdates;

export async function POST(req: NextRequest) {
  try {
    const secretHeader = req.headers.get("x-telegram-bot-api-secret-token");
    if (!TelegramAuthService.verifyWebhookSecret(secretHeader)) {
      return NextResponse.json(
        { ok: false, error: "Webhook secret tidak valid." },
        { status: 401 }
      );
    }

    const body = await req.json();

    // Deduplicate Telegram update_id to prevent replay / duplicate drafts
    if (body.update_id !== undefined && body.update_id !== null) {
      const updateKey = String(body.update_id);
      if (processedUpdates.has(updateKey)) {
        return NextResponse.json({ ok: true, deduplicated: true, text: "Update sudah diproses." });
      }
      processedUpdates.add(updateKey);
      if (processedUpdates.size > 5000) {
        const first = processedUpdates.values().next().value;
        if (first) processedUpdates.delete(first);
      }
    }

    // Handle inline callback button (CMD:/... menu buttons or KONFIRMASI / KOREKSI / BATAL)
    if (body.callback_query) {
      const callbackId = String(body.callback_query.id || "");
      const fromId = String(body.callback_query.from?.id || "");
      const chatId = body.callback_query.message?.chat?.id ?? fromId;
      const data = String(body.callback_query.data || "");

      if (data.startsWith("CMD:")) {
        const cmd = data.slice(4);
        const reply = await TelegramBotService.handleIncomingMessage({
          telegramUserId: fromId,
          text: cmd,
        });
        if (callbackId) await TelegramApiClient.answerCallbackQuery(callbackId);
        if (chatId) {
          await TelegramApiClient.sendMessage({
            chatId,
            text: reply.text,
            inlineButtons: reply.inlineButtons,
          });
        }
        return NextResponse.json(reply, { status: reply.ok ? 200 : 403 });
      }

      const [actionRaw, draftId] = data.split(":");
      if (
        (actionRaw === "CONFIRM" || actionRaw === "EDIT" || actionRaw === "CANCEL") &&
        draftId
      ) {
        const reply = await TelegramBotService.handleAction({
          telegramUserId: fromId,
          action: actionRaw,
          draftId,
        });
        if (callbackId) await TelegramApiClient.answerCallbackQuery(callbackId, reply.ok ? "Diproses" : "Ditolak");
        if (chatId) {
          await TelegramApiClient.sendMessage({
            chatId,
            text: reply.text,
            inlineButtons: reply.inlineButtons,
          });
        }
        return NextResponse.json(reply, { status: reply.ok ? 200 : 403 });
      }
    }

    // Handle standard Telegram message / photo + caption (ANYONE_DRAFT)
    const message = body.message;
    if (message) {
      const fromId = String(message.from?.id || "");
      const chatId = message.chat?.id ?? fromId;
      const firstName = message.from?.first_name || "";
      const lastName = message.from?.last_name || "";
      const senderName = `${firstName} ${lastName}`.trim() || message.from?.username || undefined;

      // Download highest-resolution receipt photo if attached
      let imageBase64: string | undefined;
      if (Array.isArray(message.photo) && message.photo.length > 0) {
        const largest = message.photo[message.photo.length - 1];
        if (largest?.file_id) {
          imageBase64 = await TelegramApiClient.downloadFileAsBase64(String(largest.file_id));
        }
      }

      const reply = await TelegramBotService.handleIncomingMessage({
        telegramUserId: fromId,
        senderName,
        text: message.text,
        caption: message.caption,
        ocrText: body.ocrText,
        receiptUrl: body.receiptUrl,
        imageBase64,
      });

      if (chatId) {
        await TelegramApiClient.sendMessage({
          chatId,
          text: reply.text,
          inlineButtons: reply.inlineButtons,
        });
      }

      return NextResponse.json(reply, { status: reply.ok ? 200 : 403 });
    }

    return NextResponse.json({ ok: true, text: "Update diabaikan." });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Gagal memproses webhook Telegram.";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

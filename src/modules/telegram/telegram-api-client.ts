/**
 * Telegram Bot API HTTP Client
 * Sends real replies, inline keyboards, callback acknowledgements, and downloads receipt photos
 * when TELEGRAM_BOT_TOKEN is configured in `.env`.
 */

const TELEGRAM_API_BASE = "https://api.telegram.org";

function getBotToken(): string | null {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token || process.env.VITEST === "true") return null;
  return token;
}

export class TelegramApiClient {
  static isConfigured(): boolean {
    return Boolean(getBotToken());
  }

  static async sendMessage(params: {
    chatId: string | number;
    text: string;
    inlineButtons?: Array<{ text: string; callback_data: string }>;
  }): Promise<boolean> {
    const token = getBotToken();
    if (!token) return false;

    const replyMarkup =
      params.inlineButtons && params.inlineButtons.length > 0
        ? {
            inline_keyboard: params.inlineButtons.reduce<
              Array<Array<{ text: string; callback_data: string }>>
            >((rows, btn, idx) => {
              // Group 2 buttons per row for compact mobile layout
              if (idx % 2 === 0) rows.push([btn]);
              else rows[rows.length - 1].push(btn);
              return rows;
            }, []),
          }
        : undefined;

    try {
      const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: params.chatId,
          text: params.text,
          ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  static async answerCallbackQuery(callbackQueryId: string, text?: string): Promise<boolean> {
    const token = getBotToken();
    if (!token) return false;

    try {
      const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/answerCallbackQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callback_query_id: callbackQueryId,
          ...(text ? { text: text.slice(0, 180) } : {}),
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  static async downloadFileAsBase64(fileId: string): Promise<string | undefined> {
    const token = getBotToken();
    if (!token) return undefined;

    try {
      const infoRes = await fetch(
        `${TELEGRAM_API_BASE}/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`
      );
      if (!infoRes.ok) return undefined;
      const info = await infoRes.json();
      const filePath = info?.result?.file_path;
      if (!filePath) return undefined;

      const fileRes = await fetch(`${TELEGRAM_API_BASE}/file/bot${token}/${filePath}`);
      if (!fileRes.ok) return undefined;
      const buffer = Buffer.from(await fileRes.arrayBuffer());
      return buffer.toString("base64");
    } catch {
      return undefined;
    }
  }
}

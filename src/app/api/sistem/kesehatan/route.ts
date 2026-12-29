import { NextRequest, NextResponse } from "next/server";
import { authorizeOwnerRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { checkDatabaseConnection } from "@/lib/prisma";
import { TelegramBotService } from "@/modules/telegram/telegram-bot-service";
import { FundraisingService } from "@/modules/fundraising/fundraising-service";
import { DebtService } from "@/modules/debt/debt-service";
import { OfferingService } from "@/modules/offerings/offering-service";
import { formatWaktuWITA } from "@/lib/formatters";

export const dynamic = "force-dynamic";

type HealthStatus = "NORMAL" | "PERLU_PERHATIAN" | "GANGGUAN" | "BELUM_DIKONFIGURASI";

interface HealthCheckItem {
  id: string;
  label: string;
  status: HealthStatus;
  detail: string;
}

export async function GET(req: NextRequest) {
  try {
    authorizeOwnerRequest(req);

    const db = await checkDatabaseConnection();
    const offeringReminder = TelegramBotService.checkWeeklyOfferingReminder();
    const pendingDrafts = TelegramBotService.listDrafts().filter(
      (d) => d.status === "NEEDS_INFO" || d.status === "AWAITING_CONFIRMATION"
    );
    const fundraising = FundraisingService.getFundraisingReport();
    const debts = DebtService.getDebtSummary();
    const offerings = OfferingService.getOfferingsReport();

    const hasTelegram =
      Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()) &&
      Boolean(process.env.TELEGRAM_WEBHOOK_SECRET?.trim()) &&
      Boolean(process.env.OWNER_TELEGRAM_ID?.trim());
    const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
    const hasGoogle =
      Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim()) &&
      Boolean(process.env.GOOGLE_PRIVATE_KEY?.trim()) &&
      Boolean(process.env.GOOGLE_SPREADSHEET_ID?.trim());
    const hasAuthSecret = Boolean(process.env.AUTH_SECRET?.trim());
    const hasBackupKey = Boolean(process.env.BACKUP_ENCRYPTION_KEY?.trim());

    const checks: HealthCheckItem[] = [
      {
        id: "db",
        label: "Database Supabase PostgreSQL",
        status: db.connected ? "NORMAL" : "GANGGUAN",
        detail: db.connected
          ? `Terhubung (${db.latencyMs} ms)`
          : "Tidak dapat menjangkau database. Periksa DATABASE_URL / koneksi.",
      },
      {
        id: "auth",
        label: "Keamanan Sesi Login (AUTH_SECRET)",
        status: hasAuthSecret ? "NORMAL" : "PERLU_PERHATIAN",
        detail: hasAuthSecret
          ? "Kunci tanda tangan sesi terpasang."
          : "AUTH_SECRET belum diisi di environment.",
      },
      {
        id: "backup",
        label: "Enkripsi Backup (BACKUP_ENCRYPTION_KEY)",
        status: hasBackupKey ? "NORMAL" : "PERLU_PERHATIAN",
        detail: hasBackupKey
          ? "Kunci enkripsi AES-256-GCM terpasang."
          : "BACKUP_ENCRYPTION_KEY belum diisi di environment.",
      },
      {
        id: "telegram",
        label: "Bot Telegram (ANYONE_DRAFT)",
        status: hasTelegram ? "NORMAL" : "BELUM_DIKONFIGURASI",
        detail: hasTelegram
          ? "Token, webhook secret, dan OWNER_TELEGRAM_ID terpasang."
          : "Menunggu TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, dan OWNER_TELEGRAM_ID.",
      },
      {
        id: "ai",
        label: "AI & OCR Struk (Gemini Vision)",
        status: hasGemini ? "NORMAL" : "BELUM_DIKONFIGURASI",
        detail: hasGemini
          ? "GEMINI_API_KEY terpasang."
          : "GEMINI_API_KEY belum diisi (parser teks fallback aktif).",
      },
      {
        id: "google",
        label: "Google Sheets & Drive",
        status: hasGoogle ? "NORMAL" : "BELUM_DIKONFIGURASI",
        detail: hasGoogle
          ? "Kredensial service account dan Spreadsheet ID terpasang."
          : "Menunggu konfigurasi Google Service Account dan Spreadsheet ID.",
      },
    ];

    const anomalies: Array<{
      id: string;
      severity: "RENDAH" | "SEDANG" | "TINGGI";
      title: string;
      suggestion: string;
    }> = [];

    if (offeringReminder.needsReminder) {
      anomalies.push({
        id: "anom-offering",
        severity: "SEDANG",
        title: "Pengingat Persembahan Mingguan",
        suggestion: offeringReminder.message,
      });
    }
    if (pendingDrafts.length > 0) {
      anomalies.push({
        id: "anom-drafts",
        severity: "SEDANG",
        title: `${pendingDrafts.length} Draft Telegram Menunggu Konfirmasi`,
        suggestion: "Periksa dan konfirmasi draft di menu Otomasi → Telegram AI.",
      });
    }
    if (fundraising.totalReceivable > 0) {
      anomalies.push({
        id: "anom-receivable",
        severity: "RENDAH",
        title: `Sisa Piutang Pencarian Dana Rp ${fundraising.totalReceivable.toLocaleString("id-ID")}`,
        suggestion: "Pantau daftar komitmen yang belum lunas di menu Pencarian Dana.",
      });
    }
    if (debts.unpaidCount > 0) {
      anomalies.push({
        id: "anom-debt",
        severity: "RENDAH",
        title: `${debts.unpaidCount} Utang Organisasi Belum Lunas`,
        suggestion: "Periksa jadwal pembayaran di menu Utang Organisasi.",
      });
    }
    if (offerings.totalPendingHandover > 0) {
      anomalies.push({
        id: "anom-handover",
        severity: "SEDANG",
        title: `Persembahan Belum Diserahkan Rp ${offerings.totalPendingHandover.toLocaleString("id-ID")}`,
        suggestion: "Perbarui status penyerahan di menu Persembahan Ibadah.",
      });
    }

    return NextResponse.json({
      success: true,
      checkedAt: formatWaktuWITA(new Date()),
      checks,
      anomalies,
      summary: {
        normal: checks.filter((c) => c.status === "NORMAL").length,
        attention: checks.filter((c) => c.status === "PERLU_PERHATIAN").length,
        down: checks.filter((c) => c.status === "GANGGUAN").length,
        unconfigured: checks.filter((c) => c.status === "BELUM_DIKONFIGURASI").length,
        anomalyCount: anomalies.length,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Akses ditolak.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}

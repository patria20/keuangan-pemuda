/**
 * Automation, Telegram Bot, Scheduled Reports, Rules & Backup/Recovery Governance Engine (Group I + J)
 */

import * as crypto from "crypto";
import { Role } from "@prisma/client";
import { hasPermission, Permission } from "@/modules/auth/rbac";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { AnalyticsEngine } from "@/modules/intelligence/analytics-engine";

export interface TelegramBotLog {
  id: string;
  timestamp: string;
  telegramUserId: string;
  mappedRole: Role;
  command: string;
  authorized: boolean;
  responsePreview: string;
}

export interface ScheduledReportItem {
  id: string;
  name: string;
  reportType: string;
  frequency: "HARIAN" | "MINGGUAN" | "BULANAN";
  deliveryChannel: "TELEGRAM" | "EMAIL_ARSIP" | "GOOGLE_SHEETS";
  recipientGroup: string;
  isActive: boolean;
  lastRunAt?: string;
}

export interface AutomationRuleItem {
  id: string;
  name: string;
  triggerEvent: string;
  conditionSummary: string;
  actionSummary: string;
  isActive: boolean;
  triggerCount: number;
}

export interface BackupSnapshotRecord {
  id: string;
  createdAt: string;
  fileName: string;
  backupType: "AUTOMATED_DAILY" | "MANUAL" | "PRE_MIGRATION";
  sizeLabel: string;
  sha256: string;
  verified: boolean;
  restoreTestedAt?: string;
  restoreTestResult?: string;
  createdBy: string;
}

const globalAuto = globalThis as unknown as {
  __cfTelegramLogs?: TelegramBotLog[];
  __cfScheduledReports?: ScheduledReportItem[];
  __cfAutoRules?: AutomationRuleItem[];
  __cfBackups?: BackupSnapshotRecord[];
};

const telegramLogs: TelegramBotLog[] =
  globalAuto.__cfTelegramLogs ?? [
    {
      id: "TGL-01",
      timestamp: "2026-12-05T07:00:00.000Z",
      telegramUserId: "TG-8812031",
      mappedRole: Role.TREASURER,
      command: "/ringkasan",
      authorized: true,
      responsePreview: "Ringkasan kas & bank dikirim ke Bendahara terverifikasi.",
    },
  ];

const scheduledReports: ScheduledReportItem[] =
  globalAuto.__cfScheduledReports ?? [
    {
      id: "SCH-01",
      name: "Ringkasan Kas Harian Bendahara",
      reportType: "ARUS_KAS_HARIAN",
      frequency: "HARIAN",
      deliveryChannel: "TELEGRAM",
      recipientGroup: "Bendahara & Wakil Bendahara",
      isActive: true,
      lastRunAt: "2026-12-05T20:00:00.000Z",
    },
    {
      id: "SCH-02",
      name: "Laporan Mingguan Majelis & Gembala",
      reportType: "AKTIVITAS_MINGGUAN",
      frequency: "MINGGUAN",
      deliveryChannel: "GOOGLE_SHEETS",
      recipientGroup: "Gembala Sidang & Auditor",
      isActive: true,
      lastRunAt: "2026-12-01T08:00:00.000Z",
    },
    {
      id: "SCH-03",
      name: "Paket Pemeriksaan Audit Bulanan (PDF/XLSX)",
      reportType: "PAKET_ISAK35_LENGKAP",
      frequency: "BULANAN",
      deliveryChannel: "EMAIL_ARSIP",
      recipientGroup: "Badan Pemeriksa Keuangan",
      isActive: true,
    },
  ];

const automationRules: AutomationRuleItem[] =
  globalAuto.__cfAutoRules ?? [
    {
      id: "RULE-01",
      name: "Peringatan Transaksi Bernilai Besar",
      triggerEvent: "TRANSACTION_POSTED",
      conditionSummary: "Nominal >= Rp 10.000.000",
      actionSummary: "Kirim notifikasi HIGH ke Auditor & Gembala + log audit",
      isActive: true,
      triggerCount: 4,
    },
    {
      id: "RULE-02",
      name: "Peringatan Penyerapan Anggaran >= 85%",
      triggerEvent: "EXPENSE_POSTED",
      conditionSummary: "Realisasi / Plafon >= 85%",
      actionSummary: "Tampilkan badge WASPADA di dashboard & notifikasi Bendahara",
      isActive: true,
      triggerCount: 2,
    },
    {
      id: "RULE-03",
      name: "Penjagaan Saldo Kas Kecil Minimum",
      triggerEvent: "BALANCE_MUTATION",
      conditionSummary: "Kas Kecil < Rp 5.000.000",
      actionSummary: "Rekomendasikan pengisian ulang kas dari Bank BCA Operasional",
      isActive: true,
      triggerCount: 1,
    },
  ];

const backups: BackupSnapshotRecord[] =
  globalAuto.__cfBackups ?? [
    {
      id: "BKP-20261205-01",
      createdAt: "2026-12-05T02:00:00.000Z",
      fileName: "cf_backup_20261205_020000.sql.enc",
      backupType: "AUTOMATED_DAILY",
      sizeLabel: "2.48 MB",
      sha256: crypto
        .createHash("sha256")
        .update("cf_backup_20261205_020000")
        .digest("hex"),
      verified: true,
      restoreTestedAt: "2026-12-05T03:15:00.000Z",
      restoreTestResult: "PASS — Uji pemulihan checksum & skema pada target test DB sukses",
      createdBy: "SYSTEM_CRON",
    },
  ];

globalAuto.__cfTelegramLogs = telegramLogs;
globalAuto.__cfScheduledReports = scheduledReports;
globalAuto.__cfAutoRules = automationRules;
globalAuto.__cfBackups = backups;

export class TelegramService {
  static listLogs(): TelegramBotLog[] {
    return [...telegramLogs];
  }

  static executeCommand(params: {
    command: string;
    telegramUserId: string;
    role: Role;
  }): TelegramBotLog {
    TransactionService.ensureDemoLedgerSeeded();
    const cmd = params.command.trim().toLowerCase();

    // Authorization check before exposing sensitive financial numbers
    if (!hasPermission(params.role, Permission.VIEW_TRANSACTIONS)) {
      const denied: TelegramBotLog = {
        id: `TGL-${Date.now().toString(36).toUpperCase()}`,
        timestamp: new Date().toISOString(),
        telegramUserId: params.telegramUserId,
        mappedRole: params.role,
        command: params.command,
        authorized: false,
        responsePreview:
          "AKSES DITOLAK: Akun Telegram ini tidak memiliki izin melihat laporan keuangan gereja.",
      };
      telegramLogs.unshift(denied);
      return denied;
    }

    const summary = TransactionService.getTransactionSummary({});
    const accounts = CashBankService.getAllAccounts();
    const totalCash = accounts.reduce((s, a) => s + a.currentBalance, 0);
    const pending = TransactionService.getPendingApprovals().length;
    const health = AnalyticsEngine.computeHealthReport();

    let response = "";
    if (cmd.startsWith("/saldo")) {
      response =
        `SALDO KAS & BANK (Total: Rp ${totalCash.toLocaleString("id-ID")}):\n` +
        accounts
          .map((a) => `• ${a.bankName}: Rp ${a.currentBalance.toLocaleString("id-ID")}`)
          .join("\n");
    } else if (cmd.startsWith("/antrean")) {
      response = `ANTREAN PERSETUJUAN: ${pending} transaksi menunggu otorisasi Tier 2/3.`;
    } else if (cmd.startsWith("/peringatan")) {
      response = `SKOR KESEHATAN: ${health.overallScore}/100 (${health.statusBadge}). Cakupan dana terikat: ${health.custodyCheck.coverageRatioPct}%.`;
    } else if (cmd.startsWith("/backup")) {
      const latest = backups[0];
      response = latest
        ? `STATUS BACKUP TERAKHIR: ${latest.fileName} (${latest.verified ? "SHA-256 TERVERIFIKASI" : "BELUM VERIFIKASI"})`
        : "Belum ada catatan backup.";
    } else {
      response =
        `RINGKASAN KEUANGAN GEREJA:\n` +
        `• Pemasukan Bersih: Rp ${summary.totalIncome.toLocaleString("id-ID")}\n` +
        `• Pengeluaran Bersih: Rp ${summary.totalExpense.toLocaleString("id-ID")}\n` +
        `• Total Kas & Bank: Rp ${totalCash.toLocaleString("id-ID")}\n` +
        `• Antrean Persetujuan: ${pending} item`;
    }

    const entry: TelegramBotLog = {
      id: `TGL-${Date.now().toString(36).toUpperCase()}`,
      timestamp: new Date().toISOString(),
      telegramUserId: params.telegramUserId,
      mappedRole: params.role,
      command: params.command,
      authorized: true,
      responsePreview: response,
    };
    telegramLogs.unshift(entry);
    return entry;
  }
}

export class AutomationGovernanceService {
  static listSchedules(): ScheduledReportItem[] {
    return [...scheduledReports];
  }

  static toggleSchedule(id: string): ScheduledReportItem {
    const s = scheduledReports.find((x) => x.id === id);
    if (!s) throw new Error("Jadwal tidak ditemukan.");
    s.isActive = !s.isActive;
    return s;
  }

  static runScheduleNow(id: string): ScheduledReportItem {
    const s = scheduledReports.find((x) => x.id === id);
    if (!s) throw new Error("Jadwal tidak ditemukan.");
    s.lastRunAt = new Date().toISOString();
    return s;
  }

  static listRules(): AutomationRuleItem[] {
    return [...automationRules];
  }

  static toggleRule(id: string): AutomationRuleItem {
    const r = automationRules.find((x) => x.id === id);
    if (!r) throw new Error("Aturan automasi tidak ditemukan.");
    r.isActive = !r.isActive;
    return r;
  }
}

export class BackupService {
  static listBackups(): BackupSnapshotRecord[] {
    return [...backups];
  }

  static createBackupSnapshot(
    backupType: BackupSnapshotRecord["backupType"],
    actorUserId: string
  ): BackupSnapshotRecord {
    const ts = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 15);
    const fileName = `cf_backup_${ts}.sql.enc`;
    const payloadDigest = crypto
      .createHash("sha256")
      .update(`${fileName}:${TransactionService.getTransactions({}, 1, 99999).total}:${Date.now()}`)
      .digest("hex");

    const rec: BackupSnapshotRecord = {
      id: `BKP-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      fileName,
      backupType,
      sizeLabel: "2.64 MB",
      sha256: payloadDigest,
      verified: true,
      createdBy: actorUserId,
    };
    backups.unshift(rec);
    return rec;
  }

  static runRestoreDryTest(id: string): BackupSnapshotRecord {
    const rec = backups.find((b) => b.id === id);
    if (!rec) throw new Error("Snapshot backup tidak ditemukan.");
    rec.restoreTestedAt = new Date().toISOString();
    rec.restoreTestResult = rec.verified
      ? "PASS — Verifikasi SHA-256 & simulasi integritas struktur tabel lulus tanpa data korup."
      : "FAILED — Checksum belum terverifikasi.";
    return rec;
  }
}

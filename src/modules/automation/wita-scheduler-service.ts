/**
 * WITA (Asia/Makassar) Automation & Bounded Reminder Service (Section I)
 * Jadwal dapat diubah melalui pengaturan dan tidak pernah mengirim pengingat tanpa batas.
 */

import { OfferingService } from "@/modules/offerings/offering-service";
import { TelegramBotService } from "@/modules/telegram/telegram-bot-service";
import { NotificationService } from "./notification-service";

export type ScheduleJobKey =
  | "SABTU_19_KELENGKAPAN"
  | "MINGGU_PERSEMBAHAN"
  | "SABTU_MALAM_BACKUP_LAPORAN";

export interface WitaScheduleConfig {
  key: ScheduleJobKey;
  title: string;
  timezone: "Asia/Makassar";
  dayOfWeek: "SABTU" | "MINGGU";
  timeWita: string; // HH:mm
  isEnabled: boolean;
  maxFollowUpReminders: number;
  lastRunAt?: string;
}

export interface ReminderTrackingItem {
  id: string;
  jobKey: ScheduleJobKey;
  message: string;
  sentCount: number;
  maxReminders: number;
  isResolved: boolean;
  resolvedAt?: string;
  createdAt: string;
}

const globalWita = globalThis as unknown as {
  __cfWitaSchedules?: Map<ScheduleJobKey, WitaScheduleConfig>;
  __cfWitaReminders?: ReminderTrackingItem[];
};

const schedulesMap: Map<ScheduleJobKey, WitaScheduleConfig> =
  globalWita.__cfWitaSchedules ??
  new Map([
    [
      "SABTU_19_KELENGKAPAN",
      {
        key: "SABTU_19_KELENGKAPAN",
        title: "Sabtu 19.00 WITA — Kelengkapan Catatan & Pemeriksaan Persembahan",
        timezone: "Asia/Makassar",
        dayOfWeek: "SABTU",
        timeWita: "19:00",
        isEnabled: true,
        maxFollowUpReminders: 2,
      },
    ],
    [
      "MINGGU_PERSEMBAHAN",
      {
        key: "MINGGU_PERSEMBAHAN",
        title: "Minggu Setelah Ibadah — Pengingat Pencatatan Persembahan Aktual",
        timezone: "Asia/Makassar",
        dayOfWeek: "MINGGU",
        timeWita: "12:30",
        isEnabled: true,
        maxFollowUpReminders: 3,
      },
    ],
    [
      "SABTU_MALAM_BACKUP_LAPORAN",
      {
        key: "SABTU_MALAM_BACKUP_LAPORAN",
        title: "Sabtu Malam — Backup Mingguan, Sync Sheets & Laporan Mingguan",
        timezone: "Asia/Makassar",
        dayOfWeek: "SABTU",
        timeWita: "22:00",
        isEnabled: true,
        maxFollowUpReminders: 2,
      },
    ],
  ]);

const reminderLog: ReminderTrackingItem[] = globalWita.__cfWitaReminders ?? [];
globalWita.__cfWitaSchedules = schedulesMap;
globalWita.__cfWitaReminders = reminderLog;

export class WitaSchedulerService {
  static listSchedules(): WitaScheduleConfig[] {
    return Array.from(schedulesMap.values());
  }

  static updateSchedule(
    key: ScheduleJobKey,
    updates: Partial<Pick<WitaScheduleConfig, "timeWita" | "isEnabled" | "maxFollowUpReminders">>
  ): WitaScheduleConfig {
    const existing = schedulesMap.get(key);
    if (!existing) throw new Error(`Jadwal '${key}' tidak ditemukan.`);
    const updated: WitaScheduleConfig = {
      ...existing,
      ...updates,
    };
    schedulesMap.set(key, updated);
    return updated;
  }

  static triggerReminderCycle(key: ScheduleJobKey): {
    sent: boolean;
    reason?: string;
    reminder?: ReminderTrackingItem;
  } {
    const config = schedulesMap.get(key);
    if (!config || !config.isEnabled) {
      return { sent: false, reason: "Jadwal dinonaktifkan." };
    }

    const existingOpen = reminderLog.find((r) => r.jobKey === key && !r.isResolved);
    if (existingOpen) {
      if (existingOpen.sentCount >= existingOpen.maxReminders) {
        return {
          sent: false,
          reason: `Batas maksimal pengingat (${existingOpen.maxReminders}x) telah tercapai. Tidak mengirim pengingat tanpa batas.`,
          reminder: existingOpen,
        };
      }
      existingOpen.sentCount += 1;
      NotificationService.push({
        title: `Pengingat Susulan (${existingOpen.sentCount}/${existingOpen.maxReminders})`,
        message: existingOpen.message,
        severity: "MEDIUM",
        category: "SYSTEM",
      });
      return { sent: true, reminder: existingOpen };
    }

    const pendingOfferings = OfferingService.getOfferingsReport().pendingItems.length;
    const incompleteDrafts = TelegramBotService.listDrafts().filter(
      (d) => d.status === "NEEDS_INFO" || d.status === "AWAITING_CONFIRMATION"
    ).length;

    let message = config.title;
    if (key === "SABTU_19_KELENGKAPAN") {
      message = `Pengingat Sabtu 19.00 WITA: ${incompleteDrafts} draft transaksi belum lengkap/dikonfirmasi, ${pendingOfferings} persembahan menunggu status penyerahan.`;
    } else if (key === "MINGGU_PERSEMBAHAN") {
      message =
        "Pengingat Ibadah Pemuda: mohon catat persembahan aktual (lokasi, nominal, penerima, dan status penyerahan).";
    }

    const item: ReminderTrackingItem = {
      id: `REM-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      jobKey: key,
      message,
      sentCount: 1,
      maxReminders: config.maxFollowUpReminders,
      isResolved: false,
      createdAt: new Date().toISOString(),
    };
    reminderLog.unshift(item);
    config.lastRunAt = new Date().toISOString();
    schedulesMap.set(key, config);

    NotificationService.push({
      title: config.title,
      message,
      severity: "LOW",
      category: "SYSTEM",
    });

    return { sent: true, reminder: item };
  }

  static resolveReminder(reminderId: string): ReminderTrackingItem {
    const found = reminderLog.find((r) => r.id === reminderId);
    if (!found) throw new Error(`Pengingat '${reminderId}' tidak ditemukan.`);
    found.isResolved = true;
    found.resolvedAt = new Date().toISOString();
    return found;
  }

  static listReminders(): ReminderTrackingItem[] {
    return [...reminderLog];
  }

  static _clearForTest(): void {
    reminderLog.length = 0;
  }
}

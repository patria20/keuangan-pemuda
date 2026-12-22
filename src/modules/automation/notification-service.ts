/**
 * Notification & Early Warning Center Service
 * Subscribes to financial events and records actionable alerts for treasurers, pastors, and auditors.
 */

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
  category: "TRANSACTION" | "APPROVAL" | "BUDGET" | "LIQUIDITY" | "SYSTEM";
  txId?: string;
  isRead: boolean;
  createdAt: string;
}

const globalNotif = globalThis as unknown as {
  __cfNotifications?: AppNotification[];
};

const notifications: AppNotification[] =
  globalNotif.__cfNotifications ?? [
    {
      id: "NTF-INIT-01",
      title: "Antrean Otorisasi Menunggu",
      message: "Terdapat pengajuan pengeluaran Tier 2 & Tier 3 menunggu persetujuan Bendahara/Gembala.",
      severity: "MEDIUM",
      category: "APPROVAL",
      isRead: false,
      createdAt: "2026-12-05T09:00:00.000Z",
    },
    {
      id: "NTF-INIT-02",
      title: "Dana Pembangunan Aktif Terpantau",
      message: "Saldo Dana Terikat Pembangunan berada pada posisi sehat dan terisolasi dari belanja rutin.",
      severity: "LOW",
      category: "LIQUIDITY",
      isRead: false,
      createdAt: "2026-12-04T14:30:00.000Z",
    },
  ];

globalNotif.__cfNotifications = notifications;

export class NotificationService {
  static list(limit = 50): AppNotification[] {
    return [...notifications]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  static push(input: Omit<AppNotification, "id" | "isRead" | "createdAt">): AppNotification {
    const item: AppNotification = {
      ...input,
      id: `NTF-${Date.now().toString(36).toUpperCase()}`,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    notifications.unshift(item);
    if (notifications.length > 200) notifications.pop();
    return item;
  }

  static markAllRead(): number {
    let count = 0;
    for (const n of notifications) {
      if (!n.isRead) {
        n.isRead = true;
        count++;
      }
    }
    return count;
  }

  static markRead(id: string): boolean {
    const found = notifications.find((n) => n.id === id);
    if (!found) return false;
    found.isRead = true;
    return true;
  }
}

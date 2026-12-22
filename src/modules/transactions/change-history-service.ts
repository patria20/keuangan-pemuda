/**
 * Data Change History Service (Bagian 6 — RIWAYAT PERUBAHAN DATA)
 * Menyimpan nilai sebelum & sesudah perubahan, aktor, waktu, dan alasan wajib.
 */

export interface DataChangeHistoryRecord {
  id: string;
  targetTable: string;
  targetId: string;
  changeType: "EDIT" | "REVERSAL" | "SOFT_DELETE";
  beforeJson: string;
  afterJson: string;
  reason: string;
  actorUserId: string;
  changedAt: string;
}

const globalHistory = globalThis as unknown as {
  __cfDataChangeHistory?: DataChangeHistoryRecord[];
};

const changeHistoryStore: DataChangeHistoryRecord[] =
  globalHistory.__cfDataChangeHistory ?? [];
globalHistory.__cfDataChangeHistory = changeHistoryStore;

export class ChangeHistoryService {
  static recordChange(input: {
    targetTable: string;
    targetId: string;
    changeType: DataChangeHistoryRecord["changeType"];
    beforeValue: unknown;
    afterValue: unknown;
    reason: string;
    actorUserId: string;
  }): DataChangeHistoryRecord {
    if (!input.reason || input.reason.trim().length < 3) {
      throw new Error("Alasan perubahan/koreksi wajib diisi (minimal 3 karakter).");
    }

    const record: DataChangeHistoryRecord = {
      id: `CHG-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      targetTable: input.targetTable,
      targetId: input.targetId,
      changeType: input.changeType,
      beforeJson: JSON.stringify(input.beforeValue),
      afterJson: JSON.stringify(input.afterValue),
      reason: input.reason.trim(),
      actorUserId: input.actorUserId,
      changedAt: new Date().toISOString(),
    };

    changeHistoryStore.unshift(record);
    return record;
  }

  static listChanges(limit = 100): DataChangeHistoryRecord[] {
    return changeHistoryStore.slice(0, limit);
  }

  static _clearForTest(): void {
    changeHistoryStore.length = 0;
  }
}

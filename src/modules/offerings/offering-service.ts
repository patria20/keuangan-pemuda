/**
 * Separated Worship Offerings Service (Section E)
 * ATURAN MUTLAK: Persembahan ibadah TIDAK BOLEH masuk ke saldo kas pemuda.
 * Dicatat sebagai entitas terpisah untuk transparansi penyerahan ke kas jemaat/pusat.
 */

export type OfferingHandoverStatus = "BELUM_DISERAHKAN" | "DISERAHKAN" | "TERVERIFIKASI";

export interface WorshipOfferingRecord {
  id: string;
  serviceDate: string;
  location: string;
  serviceType: string;
  amount: number;
  recipient: string;
  handoverStatus: OfferingHandoverStatus;
  receiptUrl: string;
  recordedBy: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

const globalOfferings = globalThis as unknown as {
  __cfYouthOfferings?: WorshipOfferingRecord[];
};

const offeringsStore: WorshipOfferingRecord[] = globalOfferings.__cfYouthOfferings ?? [];
globalOfferings.__cfYouthOfferings = offeringsStore;

export class OfferingService {
  static recordOffering(input: {
    serviceDate: string;
    location: string;
    serviceType: string;
    amount: number;
    recipient: string;
    handoverStatus?: OfferingHandoverStatus;
    receiptUrl?: string;
    recordedBy: string;
    notes?: string;
  }): WorshipOfferingRecord {
    if (input.amount <= 0) {
      throw new Error("Nominal persembahan harus lebih dari Rp 0.");
    }
    if (!input.location.trim() || !input.serviceType.trim() || !input.recipient.trim()) {
      throw new Error("Lokasi ibadah, jenis ibadah, dan penerima wajib diisi.");
    }

    const now = new Date().toISOString();
    const record: WorshipOfferingRecord = {
      id: `PRS-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      serviceDate: input.serviceDate,
      location: input.location.trim(),
      serviceType: input.serviceType.trim(),
      amount: input.amount,
      recipient: input.recipient.trim(),
      handoverStatus: input.handoverStatus ?? "BELUM_DISERAHKAN",
      receiptUrl: input.receiptUrl?.trim() || "",
      recordedBy: input.recordedBy,
      notes: input.notes?.trim() || "",
      createdAt: now,
      updatedAt: now,
    };

    offeringsStore.unshift(record);
    return record;
  }

  static updateHandoverStatus(
    id: string,
    handoverStatus: OfferingHandoverStatus,
    receiptUrl?: string
  ): WorshipOfferingRecord {
    const idx = offeringsStore.findIndex((o) => o.id === id);
    if (idx === -1) {
      throw new Error(`Catatan persembahan '${id}' tidak ditemukan.`);
    }
    const updated: WorshipOfferingRecord = {
      ...offeringsStore[idx],
      handoverStatus,
      receiptUrl: receiptUrl ?? offeringsStore[idx].receiptUrl,
      updatedAt: new Date().toISOString(),
    };
    offeringsStore[idx] = updated;
    return updated;
  }

  static listOfferings(): WorshipOfferingRecord[] {
    return [...offeringsStore];
  }

  static getOfferingsReport() {
    const all = this.listOfferings();
    const totalCollected = all.reduce((s, o) => s + o.amount, 0);
    const totalHandedOver = all
      .filter((o) => o.handoverStatus === "DISERAHKAN" || o.handoverStatus === "TERVERIFIKASI")
      .reduce((s, o) => s + o.amount, 0);
    const totalPendingHandover = all
      .filter((o) => o.handoverStatus === "BELUM_DISERAHKAN")
      .reduce((s, o) => s + o.amount, 0);

    return {
      totalCount: all.length,
      totalCollected,
      totalHandedOver,
      totalPendingHandover,
      pendingItems: all.filter((o) => o.handoverStatus === "BELUM_DISERAHKAN"),
      items: all,
    };
  }

  static _clearForTest(): void {
    offeringsStore.length = 0;
  }
}

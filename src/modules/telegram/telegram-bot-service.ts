/**
 * Telegram AI Financial Bot Service (Section B & C)
 * Mengelola siklus Draft -> Pertanyaan Field Kurang -> Konfirmasi (KONFIRMASI/KOREKSI/BATAL) -> Posting Final.
 * Hanya transaksi yang dikonfirmasi yang boleh memengaruhi saldo.
 */

import { ApprovalStatus } from "@prisma/client";
import { TelegramAuthService } from "./telegram-auth";
import { ReceiptOcrService } from "./receipt-ocr-service";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { MasterDataService } from "@/modules/finance/master-data";
import { AuditIntegrationService } from "@/modules/transactions/audit-integration-service";
import { formatRupiah } from "@/lib/formatters";
import { NotificationService } from "@/modules/automation/notification-service";
import { OfferingService } from "@/modules/offerings/offering-service";
import { FundraisingService } from "@/modules/fundraising/fundraising-service";
import { DebtService } from "@/modules/debt/debt-service";
import { MemberService } from "@/modules/members/member-service";
import { WeeklyReportService } from "@/modules/reports/weekly-report-service";

export type DraftStatus =
  | "NEEDS_INFO"
  | "AWAITING_CONFIRMATION"
  | "AWAITING_CORRECTION"
  | "CONFIRMED"
  | "CANCELLED";

export interface TelegramTransactionDraft {
  id: string;
  telegramUserId: string;
  recorderName: string;
  mappedUserId: string;
  txType: "INCOME" | "EXPENSE";
  txDate: string | null;
  amount: number | null;
  categoryId: string | null;
  categoryName: string | null;
  programId: string;
  fundId: string;
  cashBankId: string | null;
  cashBankName: string | null;
  description: string;
  receiptUrl: string;
  missingFields: string[];
  duplicateWarning: string | null;
  status: DraftStatus;
  postedTxId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TelegramBotReply {
  ok: boolean;
  text: string;
  draft?: TelegramTransactionDraft;
  inlineButtons?: Array<{ text: string; callback_data: string }>;
  postedTxId?: string;
  latestBalance?: number;
}

const globalTgBot = globalThis as unknown as {
  __cfTgDrafts?: Map<string, TelegramTransactionDraft>;
};

const draftsStore: Map<string, TelegramTransactionDraft> =
  globalTgBot.__cfTgDrafts ?? new Map();
globalTgBot.__cfTgDrafts = draftsStore;

function formatIndoDate(iso: string | null): string {
  if (!iso) return "(Belum diisi)";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export class TelegramBotService {
  static listDrafts(telegramUserId?: string): TelegramTransactionDraft[] {
    const all = Array.from(draftsStore.values());
    if (!telegramUserId) return all;
    return all.filter((d) => d.telegramUserId === String(telegramUserId));
  }

  static getDraft(draftId: string): TelegramTransactionDraft | undefined {
    return draftsStore.get(draftId);
  }

  /**
   * Deteksi transaksi duplikat terhadap transaksi terkonfirmasi maupun draft aktif lain.
   */
  static detectDuplicate(params: {
    amount: number | null;
    txDate: string | null;
    description: string;
    excludeDraftId?: string;
  }): string | null {
    if (!params.amount || !params.txDate) return null;

    const existing = TransactionService.getTransactions(
      { startDate: params.txDate, endDate: params.txDate },
      1,
      200
    ).data;

    const matchTx = existing.find(
      (t) =>
        !t.isReversed &&
        !t.reversalTxId &&
        t.amount === params.amount &&
        t.txDate === params.txDate
    );

    if (matchTx) {
      return `Peringatan duplikat: ditemukan transaksi ${matchTx.id} dengan nominal ${formatRupiah(params.amount)} pada ${formatIndoDate(params.txDate)} (${matchTx.description}).`;
    }

    const activeDraft = Array.from(draftsStore.values()).find(
      (d) =>
        d.id !== params.excludeDraftId &&
        (d.status === "AWAITING_CONFIRMATION" || d.status === "NEEDS_INFO") &&
        d.amount === params.amount &&
        d.txDate === params.txDate
    );

    if (activeDraft) {
      return `Peringatan duplikat: ada draft aktif ${activeDraft.id} dengan nominal dan tanggal yang sama.`;
    }

    return null;
  }

  static formatConfirmationCard(draft: TelegramTransactionDraft): string {
    const jenisLabel = draft.txType === "INCOME" ? "Pemasukan" : "Pengeluaran";
    const lines = [
      "📋 KONFIRMASI TRANSAKSI PEMUDA GMIM",
      `ID Draft: ${draft.id}`,
      `• Jenis transaksi: ${jenisLabel}`,
      `• Tanggal: ${formatIndoDate(draft.txDate)}`,
      `• Nominal: ${draft.amount ? formatRupiah(draft.amount) : "(Belum diisi)"}`,
      `• Kategori: ${draft.categoryName || "(Belum dipilih)"}`,
      `• Program/kegiatan: ${draft.programId || "Operasional Umum"}`,
      `• Sumber dana: ${draft.cashBankName || "(Belum dipilih)"}`,
      `• Keterangan: ${draft.description}`,
      `• Bukti transaksi: ${draft.receiptUrl || "Teks/Struk Telegram"}`,
      `• Nama pencatat: ${draft.recorderName}`,
    ];
    if (draft.duplicateWarning) {
      lines.push("", `⚠️ ${draft.duplicateWarning}`);
    }
    return lines.join("\n");
  }

  private static computeMissingFields(draft: TelegramTransactionDraft): string[] {
    const missing: string[] = [];
    if (!draft.amount || draft.amount <= 0) missing.push("nominal");
    if (!draft.txDate) missing.push("tanggal");
    if (!draft.categoryId) missing.push("kategori");
    if (!draft.cashBankId) missing.push("sumber_dana");
    return missing;
  }

  private static buildMissingFieldQuestion(missing: string[]): string {
    const labelMap: Record<string, string> = {
      nominal: "Nominal transaksi (contoh: Rp 150.000)",
      tanggal: "Tanggal transaksi (contoh: 2026-12-06 atau 06/12/2026)",
      kategori: "Kategori transaksi (contoh: Konsumsi Kegiatan, Utilitas, Kolekte, Donasi)",
      sumber_dana: "Sumber dana (contoh: Kas Kecil, Bank BCA, atau E-Wallet QRIS)",
    };
    const prompts = missing.map((m, idx) => `${idx + 1}. ${labelMap[m] || m}`);
    return `Data struk belum lengkap. Mohon lengkapi informasi berikut sebelum konfirmasi:\n${prompts.join("\n")}`;
  }

  /**
   * Proses pesan masuk dari Telegram (teks, perintah, atau foto struk + teks OCR).
   * Kebijakan: TELEGRAM_ACCESS = ANYONE_DRAFT
   * - Siapa pun boleh mengirim pesan/bukti untuk membuat draft.
   * - Hanya OWNER yang dapat melihat /saldo serta mengonfirmasi/mengoreksi transaksi resmi.
   */
  static async handleIncomingMessage(params: {
    telegramUserId: string;
    senderName?: string;
    text?: string;
    ocrText?: string;
    caption?: string;
    receiptUrl?: string;
    imageBase64?: string;
  }): Promise<TelegramBotReply> {
    const senderId = String(params.telegramUserId || "").trim();
    if (!senderId) {
      return { ok: false, text: "⛔ Identitas pengirim Telegram tidak valid." };
    }

    if (!TelegramAuthService.checkRateLimit(senderId)) {
      return {
        ok: false,
        text: "⏳ Terlalu banyak permintaan dalam 1 menit. Silakan tunggu sebentar.",
      };
    }

    const authorizedUser = TelegramAuthService.isAuthorized(senderId);
    const isOwnerSender = TelegramAuthService.isOwner(senderId);
    const recorderName =
      authorizedUser?.fullName || params.senderName?.trim() || `Pengirim Telegram (${senderId})`;
    const mappedUserId = authorizedUser?.mappedUserId || `TG-DRAFT-${senderId}`;

    const rawInput = (params.text || "").trim();

    // Perintah cepat & menu lengkap
    if (rawInput === "/start" || rawInput === "/menu" || rawInput === "/bantuan") {
      const baseHelp = [
        `Halo ${recorderName}! Bot Keuangan Pemuda GMIM siap membantu.`,
        "",
        "📝 Kirim foto struk atau teks transaksi (contoh: 'Beli konsumsi rapat 150000 22/12/2026 Kas Tunai')",
        "• Semua pesan masuk sebagai DRAFT dan menunggu konfirmasi OWNER.",
      ];
      if (isOwnerSender) {
        baseHelp.push(
          "",
          "📌 MENU OWNER:",
          "• /saldo — Cek saldo Kas, Bank, dan E-Wallet",
          "• /transaksi — Lihat 5 transaksi terakhir",
          "• /menunggu — Draft menunggu konfirmasi OWNER",
          "• /piutang — Rekap piutang pencarian dana",
          "• /utang — Rekap utang organisasi",
          "• /persembahan — Rekap persembahan ibadah (terpisah dari kas)",
          "• /pengingat — Cek pengingat mingguan (persembahan 7 hari, draft, tagihan)",
          "• /laporan — Ringkasan laporan mingguan",
          "",
          "💬 Anda juga bisa bertanya langsung (misal: 'berapa saldo?', 'siapa belum bayar?', 'ada persembahan minggu ini?'). Bot hanya menjawab dari data nyata."
        );
      }
      return {
        ok: true,
        text: baseHelp.join("\n"),
        inlineButtons: isOwnerSender
          ? [
              { text: "💰 Saldo", callback_data: "CMD:/saldo" },
              { text: "📋 Menunggu", callback_data: "CMD:/menunggu" },
              { text: "🔔 Pengingat", callback_data: "CMD:/pengingat" },
              { text: "📊 Laporan", callback_data: "CMD:/laporan" },
            ]
          : undefined,
      };
    }

    if (rawInput === "/saldo") {
      if (!isOwnerSender) {
        return {
          ok: false,
          text: "⛔ Perintah /saldo hanya dapat diakses oleh OWNER Pemuda GMIM.",
        };
      }
      const accounts = CashBankService.getAllAccounts();
      const total = accounts.reduce((s, a) => s + a.currentBalance, 0);
      const lines = accounts.map((a) => `• ${a.bankName}: ${formatRupiah(a.currentBalance)}`);
      return {
        ok: true,
        latestBalance: total,
        text: `💰 SALDO TERBARU PEMUDA GMIM\n${lines.join("\n")}\nTotal Likuiditas: ${formatRupiah(total)}`,
      };
    }

    // Perintah OWNER tambahan (semua grounded ke data nyata, tanpa mengarang)
    if (rawInput.startsWith("/") && ["/transaksi", "/menunggu", "/piutang", "/utang", "/persembahan", "/pengingat", "/laporan"].includes(rawInput)) {
      if (!isOwnerSender) {
        return {
          ok: false,
          text: `⛔ Perintah ${rawInput} hanya dapat diakses oleh OWNER Pemuda GMIM.`,
        };
      }
      return this.handleOwnerCommand(rawInput);
    }

    // Cek pertanyaan bahasa alami dari OWNER (anti-halusinasi: selalu berbasis data nyata atau tanya balik)
    const lowerInput = rawInput.toLowerCase();
    const looksLikeQuestion =
      isOwnerSender &&
      !rawInput.startsWith("/") &&
      (rawInput.endsWith("?") ||
        /^(berapa|siapa|apa |apakah|ada |cek |lihat |tampilkan |rekap |ringkasan )/i.test(lowerInput));

    if (looksLikeQuestion) {
      return this.answerGroundedQuestion(rawInput);
    }

    // Cek apakah ada draft aktif milik pengirim yang menunggu kelengkapan info atau koreksi
    const activePendingDraft = Array.from(draftsStore.values())
      .reverse()
      .find(
        (d) =>
          d.telegramUserId === senderId &&
          (d.status === "NEEDS_INFO" || d.status === "AWAITING_CORRECTION")
      );

    if (activePendingDraft && rawInput && !rawInput.startsWith("/")) {
      return this.applyFieldUpdateToDraft(activePendingDraft, rawInput);
    }

    // Proses OCR / Ekstraksi Struk baru
    const extracted = await ReceiptOcrService.parseReceiptText({
      ocrText: params.ocrText || rawInput,
      caption: params.caption,
      imageBase64: params.imageBase64,
    });

    const cb = extracted.suggestedCashBankId
      ? CashBankService.getAccountById(extracted.suggestedCashBankId)
      : undefined;

    const draftId = `DRF-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const description =
      extracted.merchant && extracted.items.length > 0
        ? `${extracted.merchant} (${extracted.items.slice(0, 2).map((i) => i.name).join(", ")})`
        : extracted.merchant || rawInput.slice(0, 80) || "Transaksi Telegram";

    const duplicateWarning = this.detectDuplicate({
      amount: extracted.totalAmount,
      txDate: extracted.txDate,
      description,
    });

    const draft: TelegramTransactionDraft = {
      id: draftId,
      telegramUserId: senderId,
      recorderName,
      mappedUserId,
      txType: extracted.txType || "EXPENSE",
      txDate: extracted.txDate,
      amount: extracted.totalAmount,
      categoryId: extracted.suggestedCategoryId,
      categoryName: extracted.suggestedCategoryName,
      programId: "PRG-PEMUDA-UMUM",
      fundId: "FND-GEN",
      cashBankId: cb?.id || null,
      cashBankName: cb?.bankName || null,
      description,
      receiptUrl: params.receiptUrl || "",
      missingFields: extracted.missingFields,
      duplicateWarning,
      status: extracted.missingFields.length > 0 ? "NEEDS_INFO" : "AWAITING_CONFIRMATION",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    draftsStore.set(draft.id, draft);

    if (draft.missingFields.length > 0) {
      return {
        ok: true,
        draft,
        text: `${this.formatConfirmationCard(draft)}\n\n❓ ${this.buildMissingFieldQuestion(draft.missingFields)}`,
        inlineButtons: isOwnerSender ? [{ text: "BATAL", callback_data: `CANCEL:${draft.id}` }] : undefined,
      };
    }

    if (!isOwnerSender) {
      NotificationService.push({
        title: "Draft Telegram Baru (Menunggu OWNER)",
        message: `${recorderName}: ${draft.description} (${draft.amount ? formatRupiah(draft.amount) : "-"})`,
        severity: "MEDIUM",
        category: "APPROVAL",
      });
      return {
        ok: true,
        draft,
        text: `${this.formatConfirmationCard(draft)}\n\n🕒 Status: MENUNGGU KONFIRMASI OWNER. Draft Anda telah diterima dan belum memengaruhi saldo resmi.`,
      };
    }

    return {
      ok: true,
      draft,
      text: this.formatConfirmationCard(draft),
      inlineButtons: [
        { text: "KONFIRMASI", callback_data: `CONFIRM:${draft.id}` },
        { text: "KOREKSI", callback_data: `EDIT:${draft.id}` },
        { text: "BATAL", callback_data: `CANCEL:${draft.id}` },
      ],
    };
  }

  private static async applyFieldUpdateToDraft(
    draft: TelegramTransactionDraft,
    inputText: string
  ): Promise<TelegramBotReply> {
    const parsed = await ReceiptOcrService.parseReceiptText({ ocrText: inputText });

    if (parsed.totalAmount) draft.amount = parsed.totalAmount;
    if (parsed.txDate) draft.txDate = parsed.txDate;
    if (parsed.suggestedCategoryId) {
      draft.categoryId = parsed.suggestedCategoryId;
      draft.categoryName = parsed.suggestedCategoryName;
      if (parsed.txType) draft.txType = parsed.txType;
    }
    if (parsed.suggestedCashBankId) {
      const cb = CashBankService.getAccountById(parsed.suggestedCashBankId);
      if (cb) {
        draft.cashBankId = cb.id;
        draft.cashBankName = cb.bankName;
      }
    }

    draft.missingFields = this.computeMissingFields(draft);
    draft.duplicateWarning = this.detectDuplicate({
      amount: draft.amount,
      txDate: draft.txDate,
      description: draft.description,
      excludeDraftId: draft.id,
    });
    draft.status = draft.missingFields.length > 0 ? "NEEDS_INFO" : "AWAITING_CONFIRMATION";
    draft.updatedAt = new Date().toISOString();
    draftsStore.set(draft.id, draft);

    if (draft.missingFields.length > 0) {
      return {
        ok: true,
        draft,
        text: `${this.formatConfirmationCard(draft)}\n\n❓ ${this.buildMissingFieldQuestion(draft.missingFields)}`,
        inlineButtons: [{ text: "BATAL", callback_data: `CANCEL:${draft.id}` }],
      };
    }

    return {
      ok: true,
      draft,
      text: this.formatConfirmationCard(draft),
      inlineButtons: [
        { text: "KONFIRMASI", callback_data: `CONFIRM:${draft.id}` },
        { text: "KOREKSI", callback_data: `EDIT:${draft.id}` },
        { text: "BATAL", callback_data: `CANCEL:${draft.id}` },
      ],
    };
  }

  /**
   * Proses tombol aksi KONFIRMASI / KOREKSI / BATAL atau koreksi terstruktur.
   */
  static async handleAction(params: {
    telegramUserId: string;
    action: "CONFIRM" | "EDIT" | "CANCEL";
    draftId: string;
    correction?: Partial<{
      txType: "INCOME" | "EXPENSE";
      txDate: string;
      amount: number;
      categoryId: string;
      cashBankId: string;
      description: string;
    }>;
  }): Promise<TelegramBotReply> {
    const isOwner = TelegramAuthService.isOwner(params.telegramUserId);
    const user = TelegramAuthService.isAuthorized(params.telegramUserId) ?? (isOwner ? {
      telegramUserId: String(params.telegramUserId),
      fullName: process.env.OWNER_FULL_NAME || "OWNER Pemuda GMIM",
      mappedUserId: "USR-OWNER-01",
      role: "OWNER" as any,
      isActive: true,
      registeredAt: new Date().toISOString(),
    } : null);
    if (!user) {
      return { ok: false, text: "⛔ Akses ditolak. Pengguna tidak terverifikasi." };
    }
    if ((params.action === "CONFIRM" || params.action === "EDIT") && !isOwner) {
      return {
        ok: false,
        text: "⛔ Hanya OWNER yang dapat mengonfirmasi atau mengedit transaksi resmi. Draft tetap berstatus MENUNGGU KONFIRMASI OWNER.",
      };
    }

    const draft = draftsStore.get(params.draftId);
    if (!draft) {
      return { ok: false, text: `Draft '${params.draftId}' tidak ditemukan.` };
    }
    if (draft.status === "CONFIRMED") {
      return {
        ok: false,
        draft,
        text: `Draft '${draft.id}' sudah dikonfirmasi sebelumnya (${draft.postedTxId}).`,
      };
    }
    if (draft.status === "CANCELLED") {
      return { ok: false, draft, text: `Draft '${draft.id}' sudah dibatalkan.` };
    }

    if (params.action === "CANCEL") {
      draft.status = "CANCELLED";
      draft.updatedAt = new Date().toISOString();
      draftsStore.set(draft.id, draft);
      return {
        ok: true,
        draft,
        text: `❌ Draft ${draft.id} dibatalkan. Saldo tidak berubah.`,
      };
    }

    if (params.action === "EDIT") {
      if (params.correction) {
        if (params.correction.txType) draft.txType = params.correction.txType;
        if (params.correction.txDate) draft.txDate = params.correction.txDate;
        if (typeof params.correction.amount === "number" && params.correction.amount > 0) {
          draft.amount = params.correction.amount;
        }
        if (params.correction.categoryId) {
          const cat = MasterDataService.getCategoryById(params.correction.categoryId);
          draft.categoryId = params.correction.categoryId;
          draft.categoryName = cat?.name || draft.categoryName;
        }
        if (params.correction.cashBankId) {
          const cb = CashBankService.getAccountById(params.correction.cashBankId);
          if (cb) {
            draft.cashBankId = cb.id;
            draft.cashBankName = cb.bankName;
          }
        }
        if (params.correction.description) {
          draft.description = params.correction.description;
        }
        draft.missingFields = this.computeMissingFields(draft);
        draft.status = draft.missingFields.length > 0 ? "NEEDS_INFO" : "AWAITING_CONFIRMATION";
        draft.updatedAt = new Date().toISOString();
        draftsStore.set(draft.id, draft);

        return {
          ok: true,
          draft,
          text: `✏️ Draft diperbarui:\n${this.formatConfirmationCard(draft)}`,
          inlineButtons: [
            { text: "KONFIRMASI", callback_data: `CONFIRM:${draft.id}` },
            { text: "KOREKSI", callback_data: `EDIT:${draft.id}` },
            { text: "BATAL", callback_data: `CANCEL:${draft.id}` },
          ],
        };
      }

      draft.status = "AWAITING_CORRECTION";
      draft.updatedAt = new Date().toISOString();
      draftsStore.set(draft.id, draft);
      return {
        ok: true,
        draft,
        text: `✏️ Silakan kirim perbaikan untuk draft ${draft.id} (contoh: 'Nominal 125000 Bank BCA').`,
      };
    }

    // CONFIRM -> Validasi akhir & posting ke TransactionService
    const missing = this.computeMissingFields(draft);
    if (missing.length > 0 || !draft.amount || !draft.txDate || !draft.categoryId || !draft.cashBankId) {
      draft.status = "NEEDS_INFO";
      draft.missingFields = missing;
      draftsStore.set(draft.id, draft);
      return {
        ok: false,
        draft,
        text: `⚠️ Tidak dapat menyimpan sebelum lengkap.\n${this.buildMissingFieldQuestion(missing)}`,
      };
    }

    const cb = CashBankService.getAccountById(draft.cashBankId);
    const cat = MasterDataService.getCategoryById(draft.categoryId);
    const acc = cat ? MasterDataService.getAccountByCode(cat.accountCode) : undefined;
    const idempotencyKey = `TG-CONFIRM-${draft.id}`;

    let record;
    if (draft.txType === "INCOME") {
      record = TransactionService.recordIncome(
        {
          txDate: draft.txDate,
          sourceName: draft.recorderName,
          categoryId: draft.categoryId,
          fundId: draft.fundId,
          cashBankId: draft.cashBankId,
          amount: draft.amount,
          paymentMethod: draft.cashBankId.includes("EWALLET")
            ? "QRIS"
            : draft.cashBankId.includes("BANK")
            ? "BANK_TRANSFER"
            : "CASH",
          referenceNumber: draft.id,
          description: draft.description,
          receiptUrl: draft.receiptUrl,
          internalNotes: `Dicatat via Telegram (${user.telegramUserId})`,
          idempotencyKey,
        },
        user.mappedUserId,
        cb?.accountCode || "1101",
        cb?.bankName || "Kas Kecil (Brankas Gereja)",
        cat?.accountCode || "4101",
        acc?.name || cat?.name || "Pemasukan Pemuda"
      );
    } else {
      const liquidity = CashBankService.validateExpenseLiquidity({
        cashBankId: draft.cashBankId,
        fundId: draft.fundId,
        amount: draft.amount,
      });
      if (!liquidity.isValid) {
        return { ok: false, draft, text: `⛔ Saldo tidak mencukupi: ${liquidity.reason}` };
      }

      record = TransactionService.recordExpense(
        {
          txDate: draft.txDate,
          payeeName: draft.description,
          categoryId: draft.categoryId,
          fundId: draft.fundId,
          programId: draft.programId,
          cashBankId: draft.cashBankId,
          amount: draft.amount,
          paymentMethod: draft.cashBankId.includes("EWALLET")
            ? "QRIS"
            : draft.cashBankId.includes("BANK")
            ? "BANK_TRANSFER"
            : "CASH",
          invoiceNumber: draft.id,
          description: draft.description,
          receiptUrl: draft.receiptUrl,
          idempotencyKey,
        },
        user.mappedUserId,
        cat?.accountCode || "5201",
        acc?.name || cat?.name || "Beban Kegiatan Pemuda",
        cb?.accountCode || "1101",
        cb?.bankName || "Kas Kecil (Brankas Gereja)"
      );

      if (record.approvalStatus === ApprovalStatus.PENDING_APPROVAL) {
        record = TransactionService.processApproval(
          {
            txId: record.id,
            action: "APPROVE",
            comments: `Dikonfirmasi via Telegram oleh ${user.fullName}`,
          },
          user.mappedUserId,
          user.role
        );
      }
    }

    TransactionService.syncBalancesForPostedRecord(record);

    await AuditIntegrationService.logTransactionCreation(
      record.id,
      draft.txType,
      record.amount,
      {
        source: "TELEGRAM_BOT",
        draftId: draft.id,
        telegramUserId: user.telegramUserId,
      },
      { actorUserId: user.mappedUserId, clientIp: "telegram-webhook" }
    );

    draft.status = "CONFIRMED";
    draft.postedTxId = record.id;
    draft.updatedAt = new Date().toISOString();
    draftsStore.set(draft.id, draft);

    const updatedAccount = CashBankService.getAccountById(draft.cashBankId);
    const latestBalance = updatedAccount?.currentBalance ?? 0;

    return {
      ok: true,
      draft,
      postedTxId: record.id,
      latestBalance,
      text: [
        "✅ TRANSAKSI BERHASIL DISIMPAN",
        `• Nomor Transaksi: ${record.id}`,
        `• Nominal: ${formatRupiah(record.amount)}`,
        `• Sumber Dana: ${updatedAccount?.bankName || draft.cashBankId}`,
        `• Saldo Terbaru: ${formatRupiah(latestBalance)}`,
      ].join("\n"),
    };
  }

  /**
   * Mengecek apakah dalam 7 hari terakhir sudah ada catatan persembahan ibadah.
   */
  static checkWeeklyOfferingReminder(): {
    needsReminder: boolean;
    lastOfferingDate: string | null;
    daysSinceLast: number | null;
    message: string;
  } {
    const offerings = OfferingService.listOfferings();
    if (offerings.length === 0) {
      return {
        needsReminder: true,
        lastOfferingDate: null,
        daysSinceLast: null,
        message: "Belum ada catatan persembahan ibadah sama sekali. Mohon catat persembahan minggu ini.",
      };
    }
    const sorted = [...offerings].sort((a, b) => b.serviceDate.localeCompare(a.serviceDate));
    const lastDate = sorted[0].serviceDate;
    const diffMs = Date.now() - new Date(lastDate).getTime();
    const daysSinceLast = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (daysSinceLast >= 7) {
      return {
        needsReminder: true,
        lastOfferingDate: lastDate,
        daysSinceLast,
        message: `Sudah ${daysSinceLast} hari sejak persembahan terakhir (${formatIndoDate(lastDate)}). Mohon catat persembahan ibadah minggu ini.`,
      };
    }
    return {
      needsReminder: false,
      lastOfferingDate: lastDate,
      daysSinceLast,
      message: `Persembahan terakhir tercatat pada ${formatIndoDate(lastDate)} (${daysSinceLast} hari lalu).`,
    };
  }

  private static handleOwnerCommand(cmd: string): TelegramBotReply {
    if (cmd === "/transaksi") {
      const txs = TransactionService.getTransactions({}, 1, 5).data;
      if (txs.length === 0) {
        return { ok: true, text: "Belum ada transaksi resmi tercatat." };
      }
      const lines = txs.map(
        (t) =>
          `• ${t.id} | ${formatIndoDate(t.txDate)} | ${t.txType === "INCOME" ? "+" : "-"}${formatRupiah(t.amount)} — ${t.description}`
      );
      return { ok: true, text: `📒 5 TRANSAKSI TERAKHIR\n${lines.join("\n")}` };
    }

    if (cmd === "/menunggu") {
      const pending = Array.from(draftsStore.values()).filter(
        (d) => d.status === "NEEDS_INFO" || d.status === "AWAITING_CONFIRMATION"
      );
      if (pending.length === 0) {
        return { ok: true, text: "✅ Tidak ada draft yang menunggu konfirmasi OWNER." };
      }
      const lines = pending.slice(0, 5).map(
        (d) => `• ${d.id}: ${d.description} (${d.amount ? formatRupiah(d.amount) : "nominal belum lengkap"}) [${d.status}]`
      );
      return {
        ok: true,
        text: `🕒 DRAFT MENUNGGU KONFIRMASI (${pending.length})\n${lines.join("\n")}`,
      };
    }

    if (cmd === "/piutang") {
      const fr = FundraisingService.getFundraisingReport();
      return {
        ok: true,
        text: [
          "📌 REKAP PIUTANG PENCARIAN DANA",
          `• Total Target: ${formatRupiah(fr.totalTarget)}`,
          `• Sudah Diterima: ${formatRupiah(fr.totalReceived)}`,
          `• Sisa Piutang: ${formatRupiah(fr.totalReceivable)}`,
          `• Jumlah Item: ${fr.pledges.length}`,
        ].join("\n"),
      };
    }

    if (cmd === "/utang") {
      const ds = DebtService.getDebtSummary();
      return {
        ok: true,
        text: [
          "⚖️ REKAP UTANG ORGANISASI",
          `• Total Utang: ${formatRupiah(ds.totalOriginalDebt)}`,
          `• Sudah Dibayar: ${formatRupiah(ds.totalPaid)}`,
          `• Sisa Kewajiban: ${formatRupiah(ds.totalRemaining)}`,
          `• Belum Lunas: ${ds.unpaidCount} item`,
        ].join("\n"),
      };
    }

    if (cmd === "/persembahan") {
      const rep = OfferingService.getOfferingsReport();
      const rem = this.checkWeeklyOfferingReminder();
      return {
        ok: true,
        text: [
          "🙏 PERSEMBAHAN IBADAH (Terpisah dari Kas Pemuda)",
          `• Total Terkumpul: ${formatRupiah(rep.totalCollected)}`,
          `• Belum Diserahkan: ${formatRupiah(rep.totalPendingHandover)}`,
          `• Jumlah Catatan: ${rep.totalCount}`,
          "",
          `${rem.needsReminder ? "🔔" : "✅"} ${rem.message}`,
        ].join("\n"),
      };
    }

    if (cmd === "/pengingat") {
      const rem = this.checkWeeklyOfferingReminder();
      const pending = Array.from(draftsStore.values()).filter(
        (d) => d.status === "NEEDS_INFO" || d.status === "AWAITING_CONFIRMATION"
      );
      const fr = FundraisingService.getFundraisingReport();
      const ds = DebtService.getDebtSummary();
      const lines = [
        "🔔 PENGINGAT KEUANGAN PEMUDA GMIM (WITA)",
        `${rem.needsReminder ? "⚠️" : "✅"} Persembahan Mingguan: ${rem.message}`,
        `• Draft Menunggu Konfirmasi: ${pending.length} draft`,
        `• Sisa Piutang Pencarian Dana: ${formatRupiah(fr.totalReceivable)}`,
        `• Sisa Utang Organisasi: ${formatRupiah(ds.totalRemaining)}`,
      ];
      return { ok: true, text: lines.join("\n") };
    }

    // /laporan
    const weekly = WeeklyReportService.generateWeeklyReport("Minggu Berjalan");
    return {
      ok: true,
      text: WeeklyReportService.formatTelegramSummary(weekly),
    };
  }

  private static answerGroundedQuestion(question: string): TelegramBotReply {
    const q = question.toLowerCase();
    if (q.includes("saldo") || q.includes("kas") || q.includes("bank") || q.includes("uang")) {
      const accounts = CashBankService.getAllAccounts();
      const total = accounts.reduce((s, a) => s + a.currentBalance, 0);
      const lines = accounts.map((a) => `• ${a.bankName}: ${formatRupiah(a.currentBalance)}`);
      return { ok: true, latestBalance: total, text: `Berdasarkan data aktual saat ini:\n${lines.join("\n")}\nTotal: ${formatRupiah(total)}` };
    }
    if (q.includes("persembahan")) return this.handleOwnerCommand("/persembahan");
    if (q.includes("piutang") || q.includes("pencarian dana") || q.includes("belum bayar")) {
      return this.handleOwnerCommand("/piutang");
    }
    if (q.includes("utang")) return this.handleOwnerCommand("/utang");
    if (q.includes("tabungan")) {
      const totalSavings = MemberService.listMembers().reduce((s, m) => s + m.savingsBalance, 0);
      return { ok: true, text: `Berdasarkan data anggota saat ini, total tabungan anggota (terpisah dari kas organisasi): ${formatRupiah(totalSavings)}.` };
    }
    if (q.includes("iuran")) {
      const obs = MemberService.listObligations();
      const paid = obs.reduce((s, o) => s + o.paidAmount, 0);
      const target = obs.reduce((s, o) => s + o.targetAmount, 0);
      return { ok: true, text: `Berdasarkan data iuran saat ini:\n• Total Kewajiban: ${formatRupiah(target)}\n• Sudah Dibayar: ${formatRupiah(paid)}\n• Sisa: ${formatRupiah(Math.max(0, target - paid))}` };
    }
    if (q.includes("draft") || q.includes("menunggu") || q.includes("konfirmasi")) {
      return this.handleOwnerCommand("/menunggu");
    }
    if (q.includes("pengingat") || q.includes("minggu ini")) {
      return this.handleOwnerCommand("/pengingat");
    }
    if (q.includes("laporan")) return this.handleOwnerCommand("/laporan");

    // Anti-halusinasi: jika pertanyaan tidak jelas/belum didukung, tanya balik dengan jujur
    return {
      ok: true,
      text: [
        "Saya tidak ingin menebak atau mengarang data.",
        "Mohon perjelas pertanyaan Anda — misalnya:",
        "• 'Berapa saldo kas sekarang?'",
        "• 'Ada persembahan minggu ini?'",
        "• 'Berapa sisa piutang pencarian dana?'",
        "• 'Berapa total tabungan anggota?'",
        "• 'Lihat draft menunggu konfirmasi'",
        "Atau ketik /menu untuk melihat semua perintah.",
      ].join("\n"),
    };
  }

  static _clearDraftsForTest(): void {
    draftsStore.clear();
  }
}

/**
 * AI Receipt OCR & Transaction Categorization Service (Section B)
 * Mengekstrak tanggal, toko, daftar barang, nominal total, jenis, kategori,
 * serta melaporkan missingFields agar bot tidak pernah berasumsi.
 */

import { MasterDataService } from "@/modules/finance/master-data";

export interface ReceiptLineItem {
  name: string;
  qty?: number;
  price?: number;
}

export interface ReceiptExtractionResult {
  merchant: string | null;
  txDate: string | null;
  items: ReceiptLineItem[];
  totalAmount: number | null;
  txType: "INCOME" | "EXPENSE" | null;
  suggestedCategoryId: string | null;
  suggestedCategoryName: string | null;
  suggestedCashBankId: string | null;
  confidence: number;
  missingFields: string[];
  rawText: string;
}

const CATEGORY_KEYWORDS: Array<{
  keywords: string[];
  categoryId: string;
  txType: "INCOME" | "EXPENSE";
}> = [
  { keywords: ["konsumsi", "makan", "minum", "snack", "nasi", "kue", "aqua", "indomaret", "alfamart", "bakery"], categoryId: "CAT-KGT", txType: "EXPENSE" },
  { keywords: ["listrik", "pln", "pdam", "air", "internet", "wifi", "pulsa", "telkom"], categoryId: "CAT-UTL", txType: "EXPENSE" },
  { keywords: ["kertas", "print", "fotokopi", "spidol", "atk", "tinta", "gramedia"], categoryId: "CAT-ATK", txType: "EXPENSE" },
  { keywords: ["sound", "mic", "kabel", "speaker", "kamera", "multimedia"], categoryId: "CAT-SND", txType: "EXPENSE" },
  { keywords: ["honor", "pembicara", "pelayan", "transport"], categoryId: "CAT-HON", txType: "EXPENSE" },
  { keywords: ["diakonia", "sakit", "bantuan", "kasih"], categoryId: "CAT-EXP-DIA", txType: "EXPENSE" },
  { keywords: ["kolekte", "ibadah", "persembahan"], categoryId: "CAT-KLK", txType: "INCOME" },
  { keywords: ["donasi", "sumbangan", "ucapan syukur"], categoryId: "CAT-DON", txType: "INCOME" },
  { keywords: ["perpuluhan", "persepuluhan"], categoryId: "CAT-PPL", txType: "INCOME" },
];

function parseIndonesianAmount(text: string): number | null {
  // Prioritaskan baris dengan kata Total / Jumlah / Bayar / Nominal
  const lines = text.split(/\r?\n/);
  const totalRegex = /(?:total|jumlah|bayar|nominal|rp)\s*[:=]?\s*(?:rp\.?\s*)?([\d.,]+)/i;
  for (let i = lines.length - 1; i >= 0; i--) {
    const match = lines[i].match(totalRegex);
    if (match) {
      const cleaned = match[1].replace(/[.,](?=\d{3}(?:\D|$))/g, "").replace(/[^\d]/g, "");
      const val = parseInt(cleaned, 10);
      if (val > 0) return val;
    }
  }

  // Fallback: cari angka Rupiah eksplisit seperti "Rp 150.000" atau "150000"
  const rpMatch = text.match(/rp\.?\s*([\d.,]{3,})/i);
  if (rpMatch) {
    const cleaned = rpMatch[1].replace(/[.,](?=\d{3}(?:\D|$))/g, "").replace(/[^\d]/g, "");
    const val = parseInt(cleaned, 10);
    if (val > 0) return val;
  }

  return null;
}

function parseDateFromText(text: string): string | null {
  // Format YYYY-MM-DD
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  // Format DD/MM/YYYY atau DD-MM-YYYY
  const dmy = text.match(/\b(\d{2})[/-](\d{2})[/-](20\d{2})\b/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;

  return null;
}

function parseAccountHint(text: string): string | null {
  const lower = text.toLowerCase();
  if (lower.includes("bca")) return "CB-BANK-BCA";
  if (lower.includes("bni")) return "CB-BANK-BNI";
  if (lower.includes("bri")) return "CB-BANK-BRI";
  if (lower.includes("qris") || lower.includes("ewallet") || lower.includes("e-wallet") || lower.includes("ovo") || lower.includes("gopay") || lower.includes("dana")) {
    return "CB-EWALLET-01";
  }
  if (lower.includes("kas") || lower.includes("tunai") || lower.includes("cash")) return "CB-CASH-01";
  return null;
}

export class ReceiptOcrService {
  /**
   * Ekstrak informasi struk dari teks OCR / caption atau panggilan Gemini Vision jika tersedia.
   */
  static async parseReceiptText(params: {
    ocrText: string;
    caption?: string;
    imageBase64?: string;
    mimeType?: string;
  }): Promise<ReceiptExtractionResult> {
    let combinedText = [params.ocrText, params.caption].filter(Boolean).join("\n").trim();

    // Opsional: jika imageBase64 + GEMINI_API_KEY tersedia dan bukan test offline
    if (params.imageBase64 && process.env.GEMINI_API_KEY && !process.env.VITEST) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: "Ekstrak teks struk belanja ini secara akurat: nama toko, tanggal (YYYY-MM-DD), daftar barang, dan total nominal IDR.",
                    },
                    {
                      inlineData: {
                        mimeType: params.mimeType || "image/jpeg",
                        data: params.imageBase64,
                      },
                    },
                  ],
                },
              ],
            }),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const aiText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (aiText) {
            combinedText = `${combinedText}\n${aiText}`.trim();
          }
        }
      } catch {
        // Fallback ke parser teks jika jaringan tidak tersedia
      }
    }

    const lines = combinedText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const merchant =
      lines.find(
        (l) =>
          !/total|jumlah|tanggal|rp\s*\d/i.test(l) &&
          !/^\d{2}[/-]\d{2}[/-]\d{4}/.test(l) &&
          l.length >= 3
      ) || null;

    const txDate = parseDateFromText(combinedText);
    const totalAmount = parseIndonesianAmount(combinedText);
    const lower = combinedText.toLowerCase();

    let txType: "INCOME" | "EXPENSE" | null = null;
    let suggestedCategoryId: string | null = null;

    if (lower.includes("pemasukan") || lower.includes("terima") || lower.includes("masuk")) {
      txType = "INCOME";
    } else if (
      lower.includes("pengeluaran") ||
      lower.includes("beli") ||
      lower.includes("bayar") ||
      lower.includes("struk") ||
      totalAmount !== null
    ) {
      txType = "EXPENSE";
    }

    for (const rule of CATEGORY_KEYWORDS) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        suggestedCategoryId = rule.categoryId;
        txType = rule.txType;
        break;
      }
    }

    const categories = MasterDataService.getCategories();
    const cat = suggestedCategoryId
      ? categories.find((c) => c.id === suggestedCategoryId)
      : undefined;

    const items: ReceiptLineItem[] = lines
      .filter((l) => /\d+/.test(l) && !/total|jumlah|tanggal|bayar/i.test(l))
      .slice(0, 10)
      .map((l) => ({ name: l }));

    const suggestedCashBankId = parseAccountHint(combinedText);

    const missingFields: string[] = [];
    if (!totalAmount) missingFields.push("nominal");
    if (!txDate) missingFields.push("tanggal");
    if (!suggestedCategoryId) missingFields.push("kategori");
    if (!suggestedCashBankId) missingFields.push("sumber_dana");

    const filledCount = 4 - missingFields.length;
    const confidence = Number((filledCount / 4).toFixed(2));

    return {
      merchant,
      txDate,
      items,
      totalAmount,
      txType,
      suggestedCategoryId,
      suggestedCategoryName: cat?.name || null,
      suggestedCashBankId,
      confidence,
      missingFields,
      rawText: combinedText,
    };
  }
}

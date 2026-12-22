/**
 * Indonesian Rupiah, Date (WITA / Asia/Makassar), and Percentage Formatting Utilities
 * Pemuda GMIM Finance — Primary Currency: IDR | Timezone: Asia/Makassar (WITA)
 */

export const OFFICIAL_TIMEZONE = "Asia/Makassar";

export function formatRupiah(amount: number | string | bigint | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return "Rp 0";
  }

  const numericValue = typeof amount === "number" ? amount : Number(amount);

  const formatted = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(numericValue);

  return formatted.replace(/\u00a0/g, " ");
}

export function formatTanggalWITA(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: OFFICIAL_TIMEZONE,
    year: "numeric",
    month: "long",
    day: "2-digit",
  }).format(d);
}

export function formatWaktuWITA(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "-";

  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: OFFICIAL_TIMEZONE,
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d) + " WITA"
  );
}

/**
 * Backward-compatible aliases — standardized to WITA (Asia/Makassar).
 */
export const formatTanggalWIB = formatTanggalWITA;
export const formatWaktuWIB = formatWaktuWITA;

export function formatPersentase(value: number | string | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || isNaN(Number(value))) {
    return "0,0%";
  }

  const num = typeof value === "number" ? value : Number(value);

  return new Intl.NumberFormat("id-ID", {
    style: "percent",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num / 100);
}

export function formatAngka(value: number | string | null | undefined): string {
  if (value === null || value === undefined || isNaN(Number(value))) {
    return "0";
  }
  const num = typeof value === "number" ? value : Number(value);
  return new Intl.NumberFormat("id-ID").format(num);
}

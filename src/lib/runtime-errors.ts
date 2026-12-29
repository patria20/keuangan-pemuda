/**
 * P0 Runtime Error Classification Helper
 * Clearly distinguishes EMPTY_DATA from real system, permission, validation, and DB connection errors.
 */

export type RuntimeErrorCode =
  | "EMPTY_DATA"
  | "CONNECTION_ERROR"
  | "PERMISSION_DENIED"
  | "VALIDATION_ERROR"
  | "SERVER_ERROR";

export interface ClassifiedRuntimeError {
  code: RuntimeErrorCode;
  message: string;
  httpStatus: number;
}

export function classifyRuntimeError(error: unknown): ClassifiedRuntimeError {
  const msg = error instanceof Error ? error.message : String(error || "");
  const lower = msg.toLowerCase();

  if (
    lower.includes("can't reach database") ||
    lower.includes("econnrefused") ||
    lower.includes("p1001") ||
    lower.includes("p1002") ||
    lower.includes("connection")
  ) {
    return {
      code: "CONNECTION_ERROR",
      message: "Koneksi database sedang tidak tersedia. Silakan coba lagi beberapa saat.",
      httpStatus: 503,
    };
  }

  if (lower.includes("sesi autentikasi") || lower.includes("login")) {
    return {
      code: "PERMISSION_DENIED",
      message: msg || "Sesi autentikasi tidak valid.",
      httpStatus: 401,
    };
  }

  if (lower.includes("akses ditolak") || lower.includes("akses dibatasi")) {
    return {
      code: "PERMISSION_DENIED",
      message: msg || "Anda tidak memiliki izin untuk tindakan ini.",
      httpStatus: 403,
    };
  }

  if (
    lower.includes("wajib diisi") ||
    lower.includes("tidak valid") ||
    lower.includes("lebih dari rp 0") ||
    lower.includes("tidak mencukupi") ||
    lower.includes("melebihi")
  ) {
    return {
      code: "VALIDATION_ERROR",
      message: msg,
      httpStatus: 400,
    };
  }

  return {
    code: "SERVER_ERROR",
    message: msg || "Terjadi kesalahan pada server.",
    httpStatus: 500,
  };
}

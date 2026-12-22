export const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".pdf", ".webp", ".doc", ".docx", ".xlsx"]);
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface AttachmentValidationResult {
  isValid: boolean;
  reason?: string;
  error?: string;
}

/**
 * Attachment Service
 * Validates file sizes, extensions, and protects against path traversal.
 */
export class AttachmentService {
  static validateAttachment(fileName: string, sizeBytes: number): AttachmentValidationResult {
    if (!fileName) {
      return { isValid: false, reason: "Nama file bukti tidak boleh kosong", error: "Nama file bukti tidak boleh kosong" };
    }

    if (sizeBytes > MAX_FILE_SIZE_BYTES) {
      const msg = `Ukuran file (${(sizeBytes / (1024 * 1024)).toFixed(1)}MB) melebihi batas maksimum 5MB`;
      return { isValid: false, reason: msg, error: msg };
    }

    const dotIndex = fileName.lastIndexOf(".");
    if (dotIndex === -1) {
      return { isValid: false, reason: "File bukti harus memiliki ekstensi (contoh: .jpg, .pdf)", error: "File bukti harus memiliki ekstensi" };
    }

    const ext = fileName.substring(dotIndex).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      const msg = `Ekstensi '${ext}' tidak didukung. Format yang diizinkan: JPG, PNG, PDF, WEBP`;
      return { isValid: false, reason: msg, error: msg };
    }

    // Path traversal check
    if (fileName.includes("..") || fileName.includes("/") || fileName.includes("\\")) {
      return { isValid: false, reason: "Nama file tidak valid (terdeteksi karakter berbahaya)", error: "Path traversal terdeteksi" };
    }

    return { isValid: true };
  }

  /**
   * Validates an attachment URL for safe file extension and path traversal.
   * Used when file is provided as a URL reference (e.g. cloud storage link).
   */
  static validateAttachmentUrl(url: string): AttachmentValidationResult {
    if (!url || url.trim() === "") {
      return { isValid: false, reason: "URL bukti tidak boleh kosong" };
    }

    // Path traversal check on the raw URL
    if (url.includes("..")) {
      return { isValid: false, reason: "URL mengandung karakter berbahaya (path traversal)" };
    }

    // Extract filename from URL (last path segment)
    let pathPart: string;
    try {
      const parsed = new URL(url);
      pathPart = parsed.pathname;
    } catch {
      return { isValid: false, reason: "Format URL tidak valid" };
    }

    const segments = pathPart.split("/");
    const fileName = segments[segments.length - 1] ?? "";

    if (!fileName) {
      return { isValid: false, reason: "URL tidak mengandung nama file" };
    }

    const dotIndex = fileName.lastIndexOf(".");
    if (dotIndex === -1) {
      return { isValid: false, reason: "File harus memiliki ekstensi yang diizinkan (.jpg, .png, .pdf)" };
    }

    const ext = fileName.substring(dotIndex).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return { isValid: false, reason: `Ekstensi '${ext}' tidak diizinkan. Format yang didukung: JPG, PNG, PDF, WEBP, DOC, XLSX` };
    }

    return { isValid: true };
  }
}

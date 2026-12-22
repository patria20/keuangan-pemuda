/**
 * Encrypted Backup, Integrity Verification & Restore Test Service (Section K & L)
 * Menggunakan AES-256-GCM + SHA-256. Tidak pernah menganggap backup berhasil
 * sebelum dekripsi & verifikasi checksum lulus.
 */

import * as crypto from "crypto";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { MemberService } from "@/modules/members/member-service";
import { OfferingService } from "@/modules/offerings/offering-service";
import { FundraisingService } from "@/modules/fundraising/fundraising-service";
import { DebtService } from "@/modules/debt/debt-service";
import { GoogleDriveArchiveService } from "@/modules/integrations/google-drive-service";
import { NotificationService } from "./notification-service";

export interface EncryptedBackupPackage {
  backupId: string;
  createdAt: string;
  backupType: "HARIAN" | "MINGGUAN_SABTU" | "MANUAL";
  fileName: string;
  ciphertextBase64: string;
  ivHex: string;
  authTagHex: string;
  plaintextSha256: string;
  recordCounts: {
    transactions: number;
    accounts: number;
    members: number;
    offerings: number;
    pledges: number;
    debts: number;
  };
  integrityVerified: boolean;
  restoreTestedAt?: string;
  restoreTestPassed?: boolean;
  driveArchiveId?: string;
  retentionDays: number;
}

const globalEncBackup = globalThis as unknown as {
  __cfEncryptedBackups?: Map<string, EncryptedBackupPackage>;
  __cfBackupRetentionDays?: number;
};

const backupStore: Map<string, EncryptedBackupPackage> =
  globalEncBackup.__cfEncryptedBackups ?? new Map();
globalEncBackup.__cfEncryptedBackups = backupStore;

function getEncryptionKey(): Buffer {
  const secret = process.env.BACKUP_ENCRYPTION_KEY || "PemudaGMIM-Backup-Key-2026-DevOnly";
  return crypto.createHash("sha256").update(secret).digest();
}

export class EncryptedBackupService {
  static getRetentionDays(): number {
    return globalEncBackup.__cfBackupRetentionDays ?? 90;
  }

  static setRetentionDays(days: number): number {
    if (days < 7) throw new Error("Retensi backup minimal 7 hari.");
    globalEncBackup.__cfBackupRetentionDays = days;
    return days;
  }

  static async createEncryptedBackup(
    backupType: EncryptedBackupPackage["backupType"] = "MANUAL"
  ): Promise<EncryptedBackupPackage> {
    try {
      const transactions = TransactionService.getTransactions({}, 1, 999999).data;
      const accounts = CashBankService.getAllAccounts();
      const members = MemberService.listMembers();
      const offerings = OfferingService.listOfferings();
      const fundraising = FundraisingService.getFundraisingReport();
      const debts = DebtService.listDebts();

      const payload = {
        schemaVersion: "pemuda-gmim-v1",
        exportedAt: new Date().toISOString(),
        transactions,
        accounts,
        members,
        offerings,
        pledges: fundraising.pledges,
        debts,
      };

      const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
      const plaintextSha256 = crypto.createHash("sha256").update(plaintext).digest("hex");

      const iv = crypto.randomBytes(12);
      const key = getEncryptionKey();
      const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
      const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
      const authTag = cipher.getAuthTag();

      const backupId = `BKP-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
      const fileName = `pemuda_gmim_backup_${backupType.toLowerCase()}_${backupId}.enc`;

      const pkg: EncryptedBackupPackage = {
        backupId,
        createdAt: new Date().toISOString(),
        backupType,
        fileName,
        ciphertextBase64: encrypted.toString("base64"),
        ivHex: iv.toString("hex"),
        authTagHex: authTag.toString("hex"),
        plaintextSha256,
        recordCounts: {
          transactions: transactions.length,
          accounts: accounts.length,
          members: members.length,
          offerings: offerings.length,
          pledges: fundraising.pledges.length,
          debts: debts.length,
        },
        integrityVerified: false,
        retentionDays: this.getRetentionDays(),
      };

      // Wajib verifikasi integritas sebelum menyatakan backup berhasil
      const verified = this.verifyBackupIntegrity(pkg);
      if (!verified.valid) {
        throw new Error(`Verifikasi integritas backup gagal: ${verified.reason}`);
      }
      pkg.integrityVerified = true;

      const archive = await GoogleDriveArchiveService.archiveFile({
        fileName,
        folderName: "BACKUP_TERENKRIPSI",
        mimeType: "application/octet-stream",
        sha256: plaintextSha256,
        sizeBytes: encrypted.length,
      });
      pkg.driveArchiveId = archive.archiveId;

      backupStore.set(backupId, pkg);
      return pkg;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Backup gagal.";
      NotificationService.push({
        title: "PERINGATAN: Backup Keuangan Gagal",
        message: msg,
        severity: "HIGH",
        category: "SYSTEM",
      });
      throw error;
    }
  }

  static verifyBackupIntegrity(pkg: EncryptedBackupPackage): {
    valid: boolean;
    reason?: string;
    decryptedPayload?: Record<string, unknown>;
  } {
    try {
      const key = getEncryptionKey();
      const iv = Buffer.from(pkg.ivHex, "hex");
      const authTag = Buffer.from(pkg.authTagHex, "hex");
      const ciphertext = Buffer.from(pkg.ciphertextBase64, "base64");

      const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
      decipher.setAuthTag(authTag);
      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

      const actualSha = crypto.createHash("sha256").update(decrypted).digest("hex");
      if (actualSha !== pkg.plaintextSha256) {
        return { valid: false, reason: "Checksum SHA-256 tidak cocok (data korup)." };
      }

      const parsed = JSON.parse(decrypted.toString("utf8"));
      if (parsed.schemaVersion !== "pemuda-gmim-v1") {
        return { valid: false, reason: "Versi skema backup tidak dikenali." };
      }

      return { valid: true, decryptedPayload: parsed };
    } catch (err: unknown) {
      return {
        valid: false,
        reason: err instanceof Error ? err.message : "Gagal mendekripsi paket backup.",
      };
    }
  }

  static testRestore(backupId: string): {
    passed: boolean;
    restoredCounts?: EncryptedBackupPackage["recordCounts"];
    reason?: string;
  } {
    const pkg = backupStore.get(backupId);
    if (!pkg) {
      return { passed: false, reason: `Backup '${backupId}' tidak ditemukan.` };
    }

    const check = this.verifyBackupIntegrity(pkg);
    pkg.restoreTestedAt = new Date().toISOString();
    pkg.restoreTestPassed = check.valid;
    backupStore.set(backupId, pkg);

    if (!check.valid || !check.decryptedPayload) {
      NotificationService.push({
        title: "Uji Restore Backup Gagal",
        message: `Backup ${backupId}: ${check.reason}`,
        severity: "HIGH",
        category: "SYSTEM",
      });
      return { passed: false, reason: check.reason };
    }

    const txLen = Array.isArray(check.decryptedPayload.transactions)
      ? check.decryptedPayload.transactions.length
      : 0;
    const accLen = Array.isArray(check.decryptedPayload.accounts)
      ? check.decryptedPayload.accounts.length
      : 0;

    return {
      passed: true,
      restoredCounts: {
        ...pkg.recordCounts,
        transactions: txLen,
        accounts: accLen,
      },
    };
  }

  static listBackups(): EncryptedBackupPackage[] {
    return Array.from(backupStore.values());
  }

  static _clearForTest(): void {
    backupStore.clear();
  }
}

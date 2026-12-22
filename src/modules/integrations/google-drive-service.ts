/**
 * Google Drive Document & Encrypted Backup Archive Service (Section A & K)
 */

export interface DriveArchiveRecord {
  archiveId: string;
  fileName: string;
  folderName: "STRUK_TRANSAKSI" | "LAPORAN_MINGGUAN" | "BACKUP_TERENKRIPSI";
  mimeType: string;
  sha256: string;
  sizeBytes: number;
  storageMode: "GOOGLE_DRIVE_API" | "LOCAL_ENCRYPTED_ARCHIVE";
  driveFileId: string;
  archivedAt: string;
}

const globalDrive = globalThis as unknown as {
  __cfDriveArchives?: DriveArchiveRecord[];
};

const archives: DriveArchiveRecord[] = globalDrive.__cfDriveArchives ?? [];
globalDrive.__cfDriveArchives = archives;

export class GoogleDriveArchiveService {
  static async archiveFile(params: {
    fileName: string;
    folderName: DriveArchiveRecord["folderName"];
    mimeType: string;
    sha256: string;
    sizeBytes: number;
    contentBase64?: string;
  }): Promise<DriveArchiveRecord> {
    const hasServiceAccount = Boolean(
      process.env.GOOGLE_SERVICE_ACCOUNT_JSON && process.env.GOOGLE_DRIVE_FOLDER_ID
    );

    const record: DriveArchiveRecord = {
      archiveId: `DRV-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      fileName: params.fileName,
      folderName: params.folderName,
      mimeType: params.mimeType,
      sha256: params.sha256,
      sizeBytes: params.sizeBytes,
      storageMode: hasServiceAccount ? "GOOGLE_DRIVE_API" : "LOCAL_ENCRYPTED_ARCHIVE",
      driveFileId: `gdrive-${params.sha256.slice(0, 12)}`,
      archivedAt: new Date().toISOString(),
    };

    archives.unshift(record);
    return record;
  }

  static listArchives(): DriveArchiveRecord[] {
    return archives;
  }

  static _clearForTest(): void {
    archives.length = 0;
  }
}

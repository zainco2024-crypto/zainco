import type { DriveBackupFile, LedgerSnapshot } from '../types/ledger';
import { formatFileTimestamp } from '../utils/formatters';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const BACKUP_FOLDER_NAME = 'صندوق خمايسة - نسخ احتياطية';
const BACKUP_PREFIX = 'khamaiseh_backup_';

export class DriveAuthError extends Error {
  constructor(message = 'انتهت صلاحية جلسة Google Drive، يرجى إعادة تسجيل الدخول.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

async function driveFetch(
  url: string,
  token: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(url, { ...init, headers });
  if (response.status === 401) {
    throw new DriveAuthError();
  }
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(errText || `خطأ في Google Drive (${response.status})`);
  }
  return response;
}

export async function ensureBackupFolder(token: string): Promise<string> {
  const query = [
    `name = '${BACKUP_FOLDER_NAME.replace(/'/g, "\\'")}'`,
    `mimeType = 'application/vnd.google-apps.folder'`,
    `trashed = false`,
  ].join(' and ');

  const params = new URLSearchParams({
    q: query,
    fields: 'files(id, name)',
    pageSize: '10',
  });

  const listRes = await driveFetch(`${DRIVE_API_BASE}/files?${params}`, token);
  const data = (await listRes.json()) as { files?: Array<{ id: string; name: string }> };

  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }

  const createRes = await driveFetch(`${DRIVE_API_BASE}/files?fields=id,name`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: BACKUP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function listDriveBackups(
  token: string,
  folderId: string
): Promise<DriveBackupFile[]> {
  const query = [
    `'${folderId}' in parents`,
    `mimeType = 'application/json'`,
    `name contains '${BACKUP_PREFIX}'`,
    `trashed = false`,
  ].join(' and ');

  const params = new URLSearchParams({
    q: query,
    orderBy: 'createdTime desc',
    fields: 'files(id, name, createdTime, modifiedTime, size, webViewLink)',
    pageSize: '50',
  });

  const res = await driveFetch(`${DRIVE_API_BASE}/files?${params}`, token);
  const data = (await res.json()) as { files?: DriveBackupFile[] };
  return data.files ?? [];
}

export async function downloadDriveBackup(
  token: string,
  fileId: string
): Promise<LedgerSnapshot> {
  const res = await driveFetch(`${DRIVE_API_BASE}/files/${fileId}?alt=media`, token);
  const parsed = (await res.json()) as LedgerSnapshot;
  if (!parsed || !Array.isArray(parsed.transactions)) {
    throw new Error('ملف النسخة الاحتياطية غير صالح.');
  }
  return parsed;
}

export async function uploadDriveBackup(
  token: string,
  folderId: string,
  snapshot: LedgerSnapshot
): Promise<DriveBackupFile> {
  const filename = `${BACKUP_PREFIX}${formatFileTimestamp(new Date(snapshot.updatedAt))}.json`;
  const metadata = {
    name: filename,
    mimeType: 'application/json',
    parents: [folderId],
    description: snapshot.backupReason,
  };

  const boundary = `khamaiseh_boundary_${Date.now()}`;
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(snapshot, null, 2),
    `--${boundary}--`,
  ].join('\r\n');

  const res = await driveFetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,createdTime,modifiedTime,size,webViewLink`,
    token,
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  return (await res.json()) as DriveBackupFile;
}

export async function uploadReportBlobToDrive(
  token: string,
  folderId: string,
  filename: string,
  mimeType: string,
  blob: Blob
): Promise<DriveBackupFile> {
  const metadata = {
    name: filename,
    mimeType,
    parents: [folderId],
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', blob);

  const res = await driveFetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,createdTime,modifiedTime,size,webViewLink`,
    token,
    {
      method: 'POST',
      body: form,
    }
  );
  return (await res.json()) as DriveBackupFile;
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  await driveFetch(`${DRIVE_API_BASE}/files/${fileId}`, token, {
    method: 'DELETE',
  });
}

export async function fetchLatestDriveBackup(
  token: string
): Promise<{
  folderId: string;
  backups: DriveBackupFile[];
  latestSnapshot: LedgerSnapshot | null;
}> {
  const folderId = await ensureBackupFolder(token);
  const backups = await listDriveBackups(token, folderId);
  if (backups.length === 0) {
    return { folderId, backups, latestSnapshot: null };
  }
  const latestSnapshot = await downloadDriveBackup(token, backups[0].id);
  return { folderId, backups, latestSnapshot };
}

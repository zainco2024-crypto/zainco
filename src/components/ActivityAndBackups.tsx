import {
  CloudUpload,
  Download,
  FileImage,
  FileSpreadsheet,
  FileText,
  History,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { ActivityLogEntry, DriveBackupFile } from '../types/ledger';
import {
  formatBytes,
  formatCurrency,
  formatDateTimeExact,
} from '../utils/formatters';

interface ActivityAndBackupsProps {
  activityLog: ActivityLogEntry[];
  backups: DriveBackupFile[];
  hasTransactions: boolean;
  isSyncing: boolean;
  isExporting: boolean;
  lastBackupTime: string | null;
  lastBackupName: string | null;
  onManualBackup: () => void;
  onRefreshBackups: () => void;
  onRestoreBackup: (file: DriveBackupFile) => void;
  onDeleteBackup: (file: DriveBackupFile) => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  onExportActivityPdf: () => void;
  onExportActivityPng: () => void;
  onExportTransactionsCsv: () => void;
  onExportActivityCsv: () => void;
  onExportJson: () => void;
  onPrintReport: () => void;
  onImportBaseline: () => void;
  onUploadPdfToDrive: () => void;
}

const ACTION_LABELS: Record<ActivityLogEntry['action'], string> = {
  add: 'إضافة حركة',
  edit: 'تعديل حركة',
  delete: 'حذف حركة',
  import: 'استيراد بيانات',
  backup: 'نسخة احتياطية',
  restore: 'استعادة نسخة',
  price_update: 'تحديث أسعار',
  option_update: 'تعديل خيارات',
  export: 'تصدير تقرير',
  settle: 'تسديد سلفة',
};

export function ActivityAndBackups({
  activityLog,
  backups,
  hasTransactions,
  isSyncing,
  isExporting,
  lastBackupTime,
  lastBackupName,
  onManualBackup,
  onRefreshBackups,
  onRestoreBackup,
  onDeleteBackup,
  onExportPdf,
  onExportPng,
  onExportActivityPdf,
  onExportActivityPng,
  onExportTransactionsCsv,
  onExportActivityCsv,
  onExportJson,
  onPrintReport,
  onImportBaseline,
  onUploadPdfToDrive,
}: ActivityAndBackupsProps) {
  return (
    <div className="space-y-6">
      {/* Export Center */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              تصدير التقارير وسجل الحركات
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              صدّر كشف الصندوق كملف PDF أو صورة PNG أو جداول CSV مع توقيت كل حركة
              باللحظة.
            </p>
          </div>
          {!hasTransactions && (
            <button
              type="button"
              onClick={onImportBaseline}
              className="rounded-xl border border-[#0284c7] bg-sky-50 px-3.5 py-2 text-xs font-bold text-[#0b4a72] hover:bg-sky-100"
            >
              استيراد كشف صندوق خمايسة الأساسي (18 وارد · 1 صادر)
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            disabled={isExporting}
            onClick={onExportPdf}
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-right text-sm font-semibold text-slate-800 hover:border-teal-700 hover:bg-teal-50/40 disabled:opacity-60"
          >
            <FileText className="h-4 w-4 shrink-0 text-rose-800" />
            <span>تصدير تقرير PDF</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={onExportPng}
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-right text-sm font-semibold text-slate-800 hover:border-teal-700 hover:bg-teal-50/40 disabled:opacity-60"
          >
            <FileImage className="h-4 w-4 shrink-0 text-teal-700" />
            <span>تصدير صورة PNG</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={onUploadPdfToDrive}
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-right text-sm font-semibold text-slate-800 hover:border-teal-700 hover:bg-teal-50/40 disabled:opacity-60"
          >
            <CloudUpload className="h-4 w-4 shrink-0 text-teal-700" />
            <span>حفظ تقرير PDF على Drive</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={onExportActivityPdf}
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-right text-sm font-semibold text-slate-800 hover:border-teal-700 hover:bg-teal-50/40 disabled:opacity-60"
          >
            <FileText className="h-4 w-4 shrink-0 text-rose-800" />
            <span>سجل الحركات بالوقت (PDF)</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={onExportActivityPng}
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-right text-sm font-semibold text-slate-800 hover:border-teal-700 hover:bg-teal-50/40 disabled:opacity-60"
          >
            <FileImage className="h-4 w-4 shrink-0 text-teal-700" />
            <span>سجل الحركات بالوقت (PNG)</span>
          </button>

          <button
            type="button"
            onClick={onExportTransactionsCsv}
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-right text-sm font-semibold text-slate-800 hover:border-teal-700 hover:bg-teal-50/40"
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-teal-700" />
            <span>تصدير جدول الحركات (CSV)</span>
          </button>

          <button
            type="button"
            onClick={onExportActivityCsv}
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-right text-sm font-semibold text-slate-800 hover:border-teal-700 hover:bg-teal-50/40"
          >
            <History className="h-4 w-4 shrink-0 text-slate-700" />
            <span>تصدير سجل العمليات (CSV)</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-slate-600" />
              JSON
            </button>
            <button
              type="button"
              onClick={onPrintReport}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4 text-slate-600" />
              طباعة
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Google Drive Backups List */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                النسخ الاحتياطية على Google Drive
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {lastBackupTime
                  ? `آخر نسخة: ${formatDateTimeExact(lastBackupTime)}${
                      lastBackupName ? ` · ${lastBackupName}` : ''
                    }`
                  : 'تُحفظ نسخة تلقائياً مع كل حركة مالية.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefreshBackups}
                disabled={isSyncing}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                تحديث
              </button>
              <button
                type="button"
                onClick={onManualBackup}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b4a72] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0284c7] disabled:opacity-60"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                {isSyncing ? 'جارٍ الحفظ...' : 'حفظ نسخة الآن'}
              </button>
            </div>
          </div>

          {backups.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500">
              لا توجد نسخ احتياطية محفوظة في Google Drive بعد. ستُنشأ أول نسخة
              تلقائياً عند تسجيل أو استيراد أول حركة.
            </div>
          ) : (
            <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
              {backups.map((file, idx) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-xs hover:bg-slate-50/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-slate-900">
                      {file.name}
                      {idx === 0 && (
                        <span className="mr-2 text-[11px] font-semibold text-teal-700">
                          الأحدث
                        </span>
                      )}
                    </div>
                    <div className="num-ltr mt-0.5 text-[11px] text-slate-500">
                      {formatDateTimeExact(file.createdTime)} ·{' '}
                      {formatBytes(file.size)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onRestoreBackup(file)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                      title="استعادة هذه النسخة"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      استعادة
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBackup(file)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-800"
                      aria-label="حذف النسخة الاحتياطية"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Live Timestamped Activity Log */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                سجل الحركات باللحظة
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                توثيق فوري بالوقت والتاريخ لكل إضافة أو تعديل أو تسديد أو نسخة
                احتياطية.
              </p>
            </div>
            <span className="num-ltr text-xs font-medium text-slate-500">
              {activityLog.length} سجل
            </span>
          </div>

          {activityLog.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500">
              سيظهر هنا سجل الحركات والتعديلات فور تنفيذ أي عملية.
            </div>
          ) : (
            <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
              {activityLog.map((entry) => (
                <div key={entry.id} className="px-5 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {ACTION_LABELS[entry.action] ?? entry.action}
                    </span>
                    <span className="num-ltr text-[11px] text-slate-500">
                      {formatDateTimeExact(entry.timestamp)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-slate-600">
                    <span>{entry.summary}</span>
                    {entry.amount !== undefined && (
                      <span
                        className={`num-ltr shrink-0 font-bold ${
                          entry.transactionType === 'incoming'
                            ? 'text-teal-700'
                            : entry.transactionType === 'outgoing'
                            ? 'text-rose-800'
                            : 'text-slate-900'
                        }`}
                      >
                        {formatCurrency(entry.amount)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

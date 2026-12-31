import { forwardRef } from 'react';
import type { ActivityLogEntry, LedgerSummary, Transaction } from '../types/ledger';
import {
  formatCurrency,
  formatDateTimeExact,
  formatNumber,
  getBalanceStatus,
} from '../utils/formatters';

interface ExportReportTemplateProps {
  mode?: 'full' | 'activity_log';
  transactions: Transaction[];
  activityLog?: ActivityLogEntry[];
  summary: LedgerSummary;
  generatedAt: string;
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

export const ExportReportTemplate = forwardRef<
  HTMLDivElement,
  ExportReportTemplateProps
>(function ExportReportTemplate(
  { mode = 'full', transactions, activityLog = [], summary, generatedAt },
  ref
) {
  const incoming = transactions.filter((t) => t.type === 'incoming');
  const outgoing = transactions.filter((t) => t.type === 'outgoing');
  const status = getBalanceStatus(summary.balance);
  const maxRows = Math.max(incoming.length, outgoing.length, 1);

  if (mode === 'activity_log') {
    return (
      <div
        ref={ref}
        dir="rtl"
        className="w-[1100px] bg-white p-8 text-slate-900"
        style={{ fontFamily: '"Cairo", system-ui, sans-serif' }}
      >
        <div className="overflow-hidden rounded-t-xl border border-sky-200">
          <div className="flex items-center justify-between bg-[#0b4a72] px-6 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-white p-1.5">
                <img
                  src="/assets/aistudio/zain_logo_000d33ec.png"
                  alt="Zain Technology"
                  className="h-9 w-auto object-contain"
                />
              </div>
              <div>
                <div className="text-lg font-extrabold">
                  سجل الحركات والعمليات بالوقت والتاريخ — صندوق خمايسة
                </div>
                <div className="text-xs font-medium text-sky-100">
                  إجمالي السجلات: {activityLog.length} · الرصيد الحالي:{' '}
                  <span className="num-ltr font-bold">
                    {formatCurrency(summary.balance)}
                  </span>
                </div>
              </div>
            </div>
            <div className="num-ltr text-xs font-bold text-sky-100">
              تاريخ التصدير: {formatDateTimeExact(generatedAt)}
            </div>
          </div>
        </div>

        <table className="w-full border-collapse border border-t-0 border-slate-300 text-xs">
          <thead>
            <tr className="bg-sky-50 text-[#0b4a72]">
              <th className="w-10 border border-slate-300 px-2 py-2.5 text-center font-extrabold">
                م
              </th>
              <th className="w-40 border border-slate-300 px-3 py-2.5 text-center font-extrabold">
                الطابع الزمني الدقيق
              </th>
              <th className="w-28 border border-slate-300 px-3 py-2.5 text-right font-extrabold">
                نوع العملية
              </th>
              <th className="border border-slate-300 px-3 py-2.5 text-right font-extrabold">
                تفاصيل الحركة
              </th>
              <th className="w-28 border border-slate-300 px-3 py-2.5 text-center font-extrabold">
                المبلغ
              </th>
            </tr>
          </thead>
          <tbody>
            {activityLog.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="border border-slate-200 px-4 py-8 text-center text-slate-500"
                >
                  لا توجد عمليات مسجلة بعد.
                </td>
              </tr>
            ) : (
              activityLog.map((entry, idx) => (
                <tr
                  key={entry.id}
                  className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                >
                  <td className="num-ltr border border-slate-300 px-2 py-2 text-center font-semibold">
                    {idx + 1}
                  </td>
                  <td className="num-ltr border border-slate-300 px-3 py-2 text-center text-[11px] font-semibold text-slate-700">
                    {formatDateTimeExact(entry.timestamp)}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-bold text-[#0b4a72]">
                    {ACTION_LABELS[entry.action] ?? entry.action}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-semibold text-slate-900">
                    {entry.summary}
                  </td>
                  <td
                    className={`num-ltr border border-slate-300 px-3 py-2 text-center font-extrabold ${
                      entry.transactionType === 'incoming'
                        ? 'text-[#059669]'
                        : entry.transactionType === 'outgoing'
                        ? 'text-[#e11d48]'
                        : 'text-slate-800'
                    }`}
                  >
                    {entry.amount !== undefined
                      ? formatCurrency(entry.amount)
                      : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="mt-4 flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/60 px-4 py-2.5 text-xs font-semibold text-[#0b4a72]">
          <span>
            إجمالي الوارد:{' '}
            <strong className="num-ltr text-[#059669]">
              {formatCurrency(summary.totalIn)}
            </strong>{' '}
            · إجمالي الصادر:{' '}
            <strong className="num-ltr text-[#e11d48]">
              {formatCurrency(summary.totalOut)}
            </strong>
          </span>
          <span>صندوق خمايسة — سجل حركات موثّق بالطابع الزمني</span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      dir="rtl"
      className="w-[1360px] bg-white p-8 text-slate-900"
      style={{ fontFamily: '"Cairo", system-ui, sans-serif' }}
    >
      {/* Report Title Header — Zain Navy Blue + Logo */}
      <div className="overflow-hidden rounded-t-xl border border-sky-200">
        <div className="flex items-center justify-between bg-[#0b4a72] px-6 py-4 text-white">
          <div className="flex items-center gap-3.5">
            <div className="rounded-lg bg-white p-1.5">
              <img
                src="/assets/aistudio/zain_logo_000d33ec.png"
                alt="Zain Technology"
                className="h-10 w-auto object-contain"
              />
            </div>
            <div>
              <div className="text-xl font-extrabold">
                سجل الوارد والصادر — صندوق خمايسة
              </div>
              <div className="text-xs font-medium text-sky-100">
                تقرير مالي تفصيلي شامل السلف وأنواع الدفعات والطابع الزمني
              </div>
            </div>
          </div>
          <div className="num-ltr text-xs font-bold text-sky-100">
            تاريخ الإصدار: {formatDateTimeExact(generatedAt)}
          </div>
        </div>

        {/* Summary KPI row matching Zain Blue + exact emerald/crimson */}
        <div className="grid grid-cols-5 divide-x divide-x-reverse divide-sky-200 border-t border-sky-200 text-center">
          <div className="bg-[#ecfdf5] px-3 py-3">
            <div className="text-xs font-bold text-slate-700">
              إجمالي الوارد (المقبوضات)
            </div>
            <div className="num-ltr mt-1 text-xl font-extrabold text-[#059669]">
              {formatCurrency(summary.totalIn)}
            </div>
          </div>
          <div className="bg-[#fff1f2] px-3 py-3">
            <div className="text-xs font-bold text-slate-700">
              إجمالي الصادر (المصروفات)
            </div>
            <div className="num-ltr mt-1 text-xl font-extrabold text-[#e11d48]">
              {formatCurrency(summary.totalOut)}
            </div>
          </div>
          <div className="bg-[#e0f2fe] px-3 py-3">
            <div className="text-xs font-extrabold text-[#0b4a72]">
              الرصيد المتبقي بالصندوق
            </div>
            <div className="num-ltr mt-1 text-xl font-extrabold text-[#0b4a72]">
              {formatCurrency(summary.balance)}
            </div>
          </div>
          <div className="bg-slate-50 px-3 py-3">
            <div className="text-xs font-bold text-slate-700">
              عدد الحركات (وارد | صادر)
            </div>
            <div className="mt-1 text-sm font-extrabold text-slate-900">
              {summary.incomingCount} وارد · {summary.outgoingCount} صادر
            </div>
          </div>
          <div className="bg-slate-50 px-3 py-3">
            <div className="text-xs font-bold text-slate-700">
              حالة مطابقة الصندوق
            </div>
            <div
              className={`mt-1 text-sm font-extrabold ${
                status.tone === 'positive'
                  ? 'text-[#059669]'
                  : status.tone === 'negative'
                  ? 'text-[#e11d48]'
                  : 'text-[#0b4a72]'
              }`}
            >
              {status.label}
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-side ledger tables matching exact reference colors */}
      <div className="mt-5 grid grid-cols-2 gap-4">
        {/* Incoming Table (#ECFDF5 / #059669 / #D1FAE5) */}
        <div className="overflow-hidden rounded-xl border border-emerald-200">
          <div className="flex items-center justify-between bg-[#ecfdf5] px-4 py-2.5">
            <span className="text-sm font-extrabold text-slate-900">
              الوارد (المقبوضات)
            </span>
            <span className="num-ltr text-sm font-extrabold text-[#059669]">
              {formatNumber(summary.totalIn)} ₪
            </span>
          </div>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                <th className="w-8 px-2 py-2 text-center font-bold">م</th>
                <th className="w-28 px-2 py-2 text-center font-bold">
                  التاريخ والوقت
                </th>
                <th className="px-2 py-2 text-right font-bold">
                  اسم المشترك / البيان
                </th>
                <th className="w-20 px-2 py-2 text-center font-bold">المبلغ</th>
                <th className="w-28 px-2 py-2 text-right font-bold">
                  التصنيف / الدفع
                </th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: maxRows }).map((_, idx) => {
                const row = incoming[idx];
                return (
                  <tr
                    key={row?.id ?? `in_empty_${idx}`}
                    className="border-b border-slate-400/70 bg-white"
                  >
                    <td className="px-2 py-1.5 text-center font-bold text-slate-700">
                      {row ? idx + 1 : ''}
                    </td>
                    <td className="num-ltr px-1.5 py-1.5 text-center text-[10px] font-semibold text-slate-600">
                      {row ? formatDateTimeExact(row.timestamp) : ''}
                    </td>
                    <td className="px-2 py-1.5 font-extrabold text-slate-900 whitespace-nowrap">
                      {row ? row.partyName : '\u00A0'}
                    </td>
                    <td className="num-ltr px-2 py-1.5 text-center font-extrabold text-[#059669]">
                      {row ? formatNumber(row.amount) : ''}
                    </td>
                    <td className="px-2 py-1.5 text-[11px] font-semibold text-slate-700">
                      {row ? `${row.entryCategory} · ${row.paymentType}` : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[#d1fae5] font-extrabold text-[#047857]">
                <td colSpan={3} className="px-3 py-2.5 text-right">
                  مجموع الوارد الكلي ({incoming.length} حركة نشطة)
                </td>
                <td className="num-ltr px-2 py-2.5 text-center text-emerald-900">
                  {formatCurrency(summary.totalIn)}
                </td>
                <td className="px-2 py-2.5" />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Outgoing Table (#FFF1F2 / #E11D48 / #FFE4E6) */}
        <div className="overflow-hidden rounded-xl border border-rose-200">
          <div className="flex items-center justify-between bg-[#fff1f2] px-4 py-2.5">
            <span className="text-sm font-extrabold text-slate-900">
              الصادر (المصروفات)
            </span>
            <span className="num-ltr text-sm font-extrabold text-[#e11d48]">
              {formatNumber(summary.totalOut)} ₪
            </span>
          </div>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                <th className="w-8 px-2 py-2 text-center font-bold">م</th>
                <th className="w-28 px-2 py-2 text-center font-bold">
                  التاريخ والوقت
                </th>
                <th className="px-2 py-2 text-right font-bold">
                  المستلم / جهة الصرف
                </th>
                <th className="w-20 px-2 py-2 text-center font-bold">المبلغ</th>
                <th className="w-32 px-2 py-2 text-right font-bold">
                  التصنيف / السلفة
                </th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: maxRows }).map((_, idx) => {
                const row = outgoing[idx];
                return (
                  <tr
                    key={row?.id ?? `out_empty_${idx}`}
                    className="border-b border-slate-400/70 bg-white"
                  >
                    <td className="px-2 py-1.5 text-center font-bold text-slate-700">
                      {row ? idx + 1 : ''}
                    </td>
                    <td className="num-ltr px-1.5 py-1.5 text-center text-[10px] font-semibold text-slate-600">
                      {row ? formatDateTimeExact(row.timestamp) : ''}
                    </td>
                    <td className="px-2 py-1.5 font-extrabold text-slate-900 whitespace-nowrap">
                      {row ? row.partyName : '\u00A0'}
                    </td>
                    <td className="num-ltr px-2 py-1.5 text-center font-extrabold text-[#e11d48]">
                      {row ? formatNumber(row.amount) : ''}
                    </td>
                    <td className="px-2 py-1.5 text-[11px] font-semibold text-slate-700">
                      {row
                        ? [row.advanceType ?? row.entryCategory, row.paymentType]
                            .filter(Boolean)
                            .join(' · ')
                        : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[#ffe4e6] font-extrabold text-[#be123c]">
                <td colSpan={3} className="px-3 py-2.5 text-right">
                  مجموع الصادر الكلي ({outgoing.length} حركة نشطة)
                </td>
                <td className="num-ltr px-2 py-2.5 text-center text-rose-950">
                  {formatCurrency(summary.totalOut)}
                </td>
                <td className="px-2 py-2.5" />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Footer summary */}
      <div className="mt-4 flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/60 px-4 py-2.5 text-xs font-semibold text-[#0b4a72]">
        <span>
          السلف المفتوحة القائمة:{' '}
          <strong className="num-ltr text-slate-900">
            {formatCurrency(summary.openAdvancesTotal)}
          </strong>{' '}
          ({summary.openAdvancesCount} سلفة)
        </span>
        <span>
          مبيعات الأجهزة والقطع:{' '}
          <strong className="num-ltr text-slate-900">
            {formatCurrency(summary.equipmentSalesTotal)}
          </strong>
        </span>
        <span>صندوق خمايسة — Zain Technology</span>
      </div>
    </div>
  );
});

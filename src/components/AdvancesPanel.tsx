import { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  HandCoins,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { OptionLists, Transaction } from '../types/ledger';
import {
  formatCurrency,
  formatDateTimeExact,
  formatNumber,
  isAdvanceTransaction,
} from '../utils/formatters';
import { getAdvanceIcon, getPaymentIcon, ShekelIcon } from './DomainIcons';

interface AdvancesPanelProps {
  transactions: Transaction[];
  options: OptionLists;
  onAddAdvance: () => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  onRepayAdvance: (tx: Transaction, repayAmount: number, paymentType: string) => void;
}

export function AdvancesPanel({
  transactions,
  options,
  onAddAdvance,
  onEdit,
  onDelete,
  onRepayAdvance,
}: AdvancesPanelProps) {
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'partial' | 'settled'>('all');
  const [repayingId, setRepayingId] = useState<string | null>(null);
  const [repayAmountStr, setRepayAmountStr] = useState('');
  const [repayMethod, setRepayMethod] = useState(options.paymentTypes[0] ?? 'نقدي / كاش');

  const advances = useMemo(
    () => transactions.filter(isAdvanceTransaction),
    [transactions]
  );

  const filtered = useMemo(() => {
    return advances.filter((adv) => {
      if (filterType !== 'all' && adv.advanceType !== filterType) return false;
      const paid = Math.min(adv.amount, Math.max(0, adv.advancePaidAmount ?? 0));
      const status =
        adv.advanceStatus === 'settled' || paid >= adv.amount
          ? 'settled'
          : paid > 0
          ? 'partial'
          : 'open';
      if (filterStatus !== 'all' && status !== filterStatus) return false;
      return true;
    });
  }, [advances, filterType, filterStatus]);

  const stats = useMemo(() => {
    let total = 0;
    let repaid = 0;
    for (const a of advances) {
      total += a.amount;
      repaid +=
        a.advanceStatus === 'settled'
          ? a.amount
          : Math.min(a.amount, Math.max(0, a.advancePaidAmount ?? 0));
    }
    return {
      total,
      repaid,
      remaining: Math.max(0, total - repaid),
    };
  }, [advances]);

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 divide-y divide-sky-100 overflow-hidden rounded-2xl border border-sky-200/80 bg-white sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-y-0">
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-700">إجمالي السلف الصادرة</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e11d48] text-white shadow-sm">
              <HandCoins className="h-[18px] w-[18px]" />
            </span>
          </div>
          <div className="num-ltr mt-2 flex items-center justify-end gap-1.5 text-2xl font-extrabold text-[#e11d48]">
            <span>{formatNumber(stats.total)}</span>
            <ShekelIcon className="h-5 w-5" />
          </div>
          <div className="mt-1 text-xs font-bold text-slate-500">{advances.length} سلفة مسجلة</div>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-700">إجمالي ما تم تسديده</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669] text-white shadow-sm">
              <CheckCircle2 className="h-[18px] w-[18px]" />
            </span>
          </div>
          <div className="num-ltr mt-2 flex items-center justify-end gap-1.5 text-2xl font-extrabold text-[#059669]">
            <span>{formatNumber(stats.repaid)}</span>
            <ShekelIcon className="h-5 w-5" />
          </div>
          <div className="mt-1 text-xs font-bold text-slate-500">يُضاف تلقائياً للوارد عند التسديد</div>
        </div>
        <div className="bg-gradient-to-l from-[#e0f2fe] to-[#f0f9ff] p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#0b4a72]">المتبقي قيد التحصيل</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0b4a72] text-white shadow-sm">
              <CalendarClock className="h-[18px] w-[18px]" />
            </span>
          </div>
          <div className="num-ltr mt-2 flex items-center justify-end gap-1.5 text-2xl font-extrabold text-[#0b4a72]">
            <span>{formatNumber(stats.remaining)}</span>
            <ShekelIcon className="h-5 w-5 text-[#0284c7]" />
          </div>
          <div className="mt-1 text-xs font-bold text-[#0b4a72]/80">الذمم القائمة من السلف</div>
        </div>
      </div>

      {/* Filters & Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-700"
          >
            <option value="all">كل أنواع السلف</option>
            {options.advanceTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) =>
              setFilterStatus(
                e.target.value as 'all' | 'open' | 'partial' | 'settled'
              )
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-700"
          >
            <option value="all">كل الحالات</option>
            <option value="open">مفتوحة</option>
            <option value="partial">مسددة جزئياً</option>
            <option value="settled">مسددة بالكامل</option>
          </select>
        </div>

        <button
          type="button"
          onClick={onAddAdvance}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#e11d48] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
        >
          <Plus className="h-4 w-4" />
          تسجيل سلفة جديدة
        </button>
      </div>

      {/* Advances Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              لا توجد سلف مطابقة للعرض حالياً.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              يمكنك تسجيل سلفة جديدة مع تحديد نوعها وتاريخ استحقاقها وكفيلها.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3 text-right">المستلم / البيان</th>
                  <th className="px-4 py-3 text-right">نوع السلفة</th>
                  <th className="px-4 py-3 text-left">مبلغ السلفة</th>
                  <th className="px-4 py-3 text-left">المسدد</th>
                  <th className="px-4 py-3 text-left">المتبقي</th>
                  <th className="px-4 py-3 text-right">الحالة والمرجع</th>
                  <th className="px-4 py-3 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((adv) => {
                  const paid =
                    adv.advanceStatus === 'settled'
                      ? adv.amount
                      : Math.min(adv.amount, Math.max(0, adv.advancePaidAmount ?? 0));
                  const remaining = Math.max(0, adv.amount - paid);
                  const statusLabel =
                    remaining === 0
                      ? 'مسددة بالكامل'
                      : paid > 0
                      ? 'مسددة جزئياً'
                      : 'مفتوحة';
                  const isRepaying = repayingId === adv.id;
                  const AdvIcon = getAdvanceIcon(adv.advanceType);
                  const PayIcon = getPaymentIcon(adv.paymentType);

                  return (
                    <tr key={adv.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-800">
                            <AdvIcon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="font-bold text-slate-900 whitespace-nowrap">
                              {adv.partyName}
                            </div>
                            <div className="num-ltr mt-0.5 text-[11px] text-slate-500">
                              {formatDateTimeExact(adv.timestamp)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <div className="font-semibold">{adv.advanceType ?? 'سلفة عامة'}</div>
                        <div className="mt-0.5 flex items-center gap-1 text-slate-500">
                          <PayIcon className="h-3 w-3" />
                          <span>{adv.paymentType}</span>
                        </div>
                      </td>
                      <td className="num-ltr px-4 py-3 text-left font-extrabold text-[#e11d48]">
                        {formatCurrency(adv.amount)}
                      </td>
                      <td className="num-ltr px-4 py-3 text-left font-bold text-[#059669]">
                        {formatCurrency(paid)}
                      </td>
                      <td className="num-ltr px-4 py-3 text-left font-extrabold text-slate-900">
                        {formatCurrency(remaining)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div
                          className={`font-bold ${
                            remaining === 0
                              ? 'text-teal-700'
                              : paid > 0
                              ? 'text-amber-700'
                              : 'text-rose-800'
                          }`}
                        >
                          {statusLabel}
                        </div>
                        {(adv.advanceDueDate || adv.advanceGuarantor) && (
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-slate-500">
                            {adv.advanceDueDate && (
                              <span className="inline-flex items-center gap-1">
                                <CalendarClock className="h-3 w-3" />
                                {adv.advanceDueDate}
                              </span>
                            )}
                            {adv.advanceGuarantor && (
                              <span className="inline-flex items-center gap-1">
                                <ShieldCheck className="h-3 w-3" />
                                {adv.advanceGuarantor}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isRepaying ? (
                          <div className="flex flex-col gap-1.5 rounded-lg border border-teal-200 bg-teal-50/50 p-2">
                            <input
                              type="number"
                              min="0.01"
                              max={remaining}
                              step="0.01"
                              value={repayAmountStr}
                              onChange={(e) => setRepayAmountStr(e.target.value)}
                              className="num-ltr w-28 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                              placeholder={String(remaining)}
                            />
                            <select
                              value={repayMethod}
                              onChange={(e) => setRepayMethod(e.target.value)}
                              className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                            >
                              {options.paymentTypes.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const amt = Number(repayAmountStr);
                                  if (!Number.isFinite(amt) || amt <= 0) return;
                                  onRepayAdvance(
                                    adv,
                                    Math.min(amt, remaining),
                                    repayMethod
                                  );
                                  setRepayingId(null);
                                  setRepayAmountStr('');
                                }}
                                className="flex-1 rounded bg-teal-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-teal-800"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setRepayingId(null)}
                                className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600"
                              >
                                إلغاء
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1">
                            {remaining > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRepayingId(adv.id);
                                  setRepayAmountStr(String(remaining));
                                  setRepayMethod(
                                    options.paymentTypes[0] ?? 'نقدي / كاش'
                                  );
                                }}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                                title="تسديد جزء أو كامل السلفة"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                تسديد
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onEdit(adv)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              aria-label="تعديل السلفة"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(adv)}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-800"
                              aria-label="حذف السلفة"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

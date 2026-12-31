import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { OptionLists, Transaction, TransactionType } from '../types/ledger';
import {
  formatDateTimeExact,
  formatNumber,
} from '../utils/formatters';
import { ShekelIcon } from './DomainIcons';

interface LedgerTableProps {
  transactions: Transaction[];
  options: OptionLists;
  onAddTransaction: (type: TransactionType) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  onToggleReviewed?: (tx: Transaction) => void;
}

export function LedgerTable({
  transactions,
  options,
  onAddTransaction,
  onEdit,
  onDelete,
  onToggleReviewed,
}: LedgerTableProps) {
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [advanceFilter, setAdvanceFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'split' | 'all'>('split');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (paymentFilter !== 'all' && tx.paymentType !== paymentFilter) return false;
      if (advanceFilter !== 'all' && tx.advanceType !== advanceFilter) return false;
      if (!q) return true;
      return (
        tx.partyName.toLowerCase().includes(q) ||
        tx.entryCategory.toLowerCase().includes(q) ||
        tx.paymentType.toLowerCase().includes(q) ||
        (tx.advanceType?.toLowerCase().includes(q) ?? false) ||
        (tx.notes?.toLowerCase().includes(q) ?? false) ||
        String(tx.amount).includes(q)
      );
    });
  }, [transactions, search, paymentFilter, advanceFilter]);

  const incoming = useMemo(
    () => filtered.filter((t) => t.type === 'incoming'),
    [filtered]
  );
  const outgoing = useMemo(
    () => filtered.filter((t) => t.type === 'outgoing'),
    [filtered]
  );

  const incomingSum = useMemo(
    () => incoming.reduce((acc, t) => acc + t.amount, 0),
    [incoming]
  );
  const outgoingSum = useMemo(
    () => outgoing.reduce((acc, t) => acc + t.amount, 0),
    [outgoing]
  );

  const splitTimestamp = (iso: string) => {
    const full = formatDateTimeExact(iso);
    const [d, t] = full.split(' ');
    return { d: d ?? full, t: t ?? '' };
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0b4a72]/60" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث باسم المشترك، البيان، المبلغ..."
              className="w-full rounded-xl border border-sky-200 bg-white py-2 pl-3 pr-9 text-sm font-medium text-slate-900 outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15"
            />
          </div>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-bold text-[#0b4a72] outline-none focus:border-[#0284c7]"
          >
            <option value="all">كل أنواع الدفعات</option>
            {options.paymentTypes.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={advanceFilter}
            onChange={(e) => setAdvanceFilter(e.target.value)}
            className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-bold text-[#0b4a72] outline-none focus:border-[#0284c7]"
          >
            <option value="all">كل أنواع السلف</option>
            {options.advanceTypes.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-sky-200 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`rounded-lg px-3.5 py-1.5 font-bold transition-colors ${
                viewMode === 'split'
                  ? 'bg-[#0b4a72] text-white'
                  : 'text-slate-600 hover:text-[#0b4a72]'
              }`}
            >
              وارد / صادر متقابل
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`rounded-lg px-3.5 py-1.5 font-bold transition-colors ${
                viewMode === 'all'
                  ? 'bg-[#0b4a72] text-white'
                  : 'text-slate-600 hover:text-[#0b4a72]'
              }`}
            >
              جدول موحّد
            </button>
          </div>
        </div>
      </div>

      {/* Split View — Exact Emerald Incoming & Crimson Outgoing Reference Styling */}
      {viewMode === 'split' ? (
        <div className="grid gap-5 xl:grid-cols-2">
          {/* Incoming Card (Emerald #059669 / #ECFDF5 / #D1FAE5) */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-emerald-200/80 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-3 bg-[#ecfdf5] px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white shadow-sm">
                  <ArrowDownLeft className="h-5 w-5" strokeWidth={2.5} />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    الوارد (المقبوضات)
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-left">
                  <div className="text-[11px] font-bold text-slate-500">
                    المجموع
                  </div>
                  <div className="num-ltr flex items-center gap-1 text-lg font-extrabold text-[#059669]">
                    <span>{formatNumber(incomingSum)}</span>
                    <ShekelIcon className="h-4 w-4" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAddTransaction('incoming')}
                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#059669] px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
                  title="إضافة حركة وارد"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">إضافة</span>
                </button>
              </div>
            </div>

            {incoming.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm font-medium text-slate-500">
                لا توجد حركات وارد مسجلة.
              </div>
            ) : (
              <div className="flex-1 overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-sm">
                  <thead>
                    <tr className="border-y border-slate-300 bg-slate-50 text-xs font-bold text-slate-600">
                      <th className="w-9 px-2 py-2.5 text-center whitespace-nowrap">م</th>
                      <th className="w-24 px-2 py-2.5 text-center whitespace-nowrap">التاريخ والوقت</th>
                      <th className="px-3 py-2.5 text-right whitespace-nowrap">اسم المشترك / البيان</th>
                      <th className="px-2.5 py-2.5 text-center whitespace-nowrap">التصنيف</th>
                      <th className="w-20 px-2 py-2.5 text-center whitespace-nowrap">المبلغ</th>
                      <th className="px-2.5 py-2.5 text-center whitespace-nowrap">طريقة الدفع</th>
                      <th className="w-12 px-1 py-2.5 text-center whitespace-nowrap">مراجع</th>
                      <th className="w-16 px-2 py-2.5 text-center whitespace-nowrap">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {incoming.map((tx, idx) => {
                      const { d, t } = splitTimestamp(tx.timestamp);
                      return (
                        <tr
                          key={tx.id}
                          className="border-b border-slate-400/70 bg-white transition-colors hover:bg-emerald-50/35"
                        >
                          <td className="num-ltr px-2 py-2.5 text-center text-xs font-semibold text-slate-700 whitespace-nowrap">
                            {idx + 1}
                          </td>
                          <td className="num-ltr px-2 py-2 text-center leading-tight whitespace-nowrap">
                            <div className="text-[11px] font-bold text-slate-800">{d}</div>
                            <div className="text-[10px] font-medium text-slate-500">{t}</div>
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <div className="text-sm font-extrabold text-slate-900 whitespace-nowrap">
                              {tx.partyName}
                            </div>
                            {tx.lineItems && tx.lineItems.length > 0 && (
                              <div className="mt-0.5 text-[11px] font-semibold text-slate-600">
                                {tx.lineItems
                                  .map((li) => `${li.name} × ${li.quantity}`)
                                  .join(' · ')}
                              </div>
                            )}
                            {tx.notes && (
                              <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                                {tx.notes}
                              </div>
                            )}
                          </td>
                          <td className="px-2.5 py-2.5 text-center text-xs font-semibold text-slate-700 whitespace-nowrap">
                            {tx.entryCategory}
                          </td>
                          <td className="num-ltr px-2 py-2.5 text-center text-sm font-extrabold text-[#059669] whitespace-nowrap">
                            {formatNumber(tx.amount)}
                          </td>
                          <td className="px-2.5 py-2.5 text-center text-xs font-bold text-slate-700 whitespace-nowrap">
                            {tx.paymentType}
                          </td>
                          <td className="px-1 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => onToggleReviewed?.(tx)}
                              className={`mx-auto flex h-4.5 w-4.5 items-center justify-center rounded-full border transition-colors ${
                                tx.reviewed
                                  ? 'border-[#059669] bg-[#059669] text-white'
                                  : 'border-slate-400 bg-white text-transparent hover:border-[#059669]'
                              }`}
                              aria-label="تحديد كمراجع"
                              title={tx.reviewed ? 'تمت المراجعة' : 'تحديد كمراجع'}
                            >
                              <Check className="h-3 w-3" strokeWidth={3} />
                            </button>
                          </td>
                          <td className="px-2 py-2.5">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEdit(tx)}
                                className="rounded p-1 text-slate-500 hover:bg-sky-50 hover:text-[#0b4a72]"
                                aria-label="تعديل"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDelete(tx)}
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-[#e11d48]"
                                aria-label="حذف"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Incoming Exact Footer */}
            <div className="mt-auto flex items-center justify-between bg-[#d1fae5] px-5 py-3 text-sm font-extrabold text-[#047857]">
              <span>مجموع الوارد الكلي</span>
              <div className="flex items-center gap-5">
                <span className="num-ltr inline-flex items-center gap-1 text-base font-extrabold text-emerald-900">
                  {formatNumber(incomingSum)}
                  <ShekelIcon className="h-4 w-4 text-[#059669]" />
                </span>
                <span className="text-xs font-bold text-[#047857]">
                  {incoming.length} حركة نشطة
                </span>
              </div>
            </div>
          </div>

          {/* Outgoing Card (Crimson #E11D48 / #FFF1F2 / #FFE4E6) */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-rose-200/80 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-3 bg-[#fff1f2] px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e11d48] text-white shadow-sm">
                  <ArrowUpRight className="h-5 w-5" strokeWidth={2.5} />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    الصادر (المصروفات)
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-left">
                  <div className="text-[11px] font-bold text-slate-500">
                    المجموع
                  </div>
                  <div className="num-ltr flex items-center gap-1 text-lg font-extrabold text-[#e11d48]">
                    <span>{formatNumber(outgoingSum)}</span>
                    <ShekelIcon className="h-4 w-4" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAddTransaction('outgoing')}
                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#e11d48] px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-rose-700"
                  title="إضافة حركة صادر أو سلفة"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">إضافة</span>
                </button>
              </div>
            </div>

            {outgoing.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm font-medium text-slate-500">
                لا توجد حركات صادر أو سلف مسجلة.
              </div>
            ) : (
              <div className="flex-1 overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-sm">
                  <thead>
                    <tr className="border-y border-slate-300 bg-slate-50 text-xs font-bold text-slate-600">
                      <th className="w-9 px-2 py-2.5 text-center whitespace-nowrap">م</th>
                      <th className="w-24 px-2 py-2.5 text-center whitespace-nowrap">التاريخ والوقت</th>
                      <th className="px-3 py-2.5 text-right whitespace-nowrap">المستلم / جهة الصرف</th>
                      <th className="px-2.5 py-2.5 text-center whitespace-nowrap">التصنيف</th>
                      <th className="w-20 px-2 py-2.5 text-center whitespace-nowrap">المبلغ</th>
                      <th className="px-2.5 py-2.5 text-center whitespace-nowrap">البيان / ملاحظات</th>
                      <th className="w-12 px-1 py-2.5 text-center whitespace-nowrap">مراجع</th>
                      <th className="w-16 px-2 py-2.5 text-center whitespace-nowrap">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outgoing.map((tx, idx) => {
                      const { d, t } = splitTimestamp(tx.timestamp);
                      return (
                        <tr
                          key={tx.id}
                          className="border-b border-slate-400/70 bg-white transition-colors hover:bg-rose-50/35"
                        >
                          <td className="num-ltr px-2 py-2.5 text-center text-xs font-semibold text-slate-700 whitespace-nowrap">
                            {idx + 1}
                          </td>
                          <td className="num-ltr px-2 py-2 text-center leading-tight whitespace-nowrap">
                            <div className="text-[11px] font-bold text-slate-800">{d}</div>
                            <div className="text-[10px] font-medium text-slate-500">{t}</div>
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <div className="text-sm font-extrabold text-slate-900 whitespace-nowrap">
                              {tx.partyName}
                            </div>
                            {tx.advanceType && (
                              <div className="mt-0.5 text-[11px] font-bold text-[#e11d48] whitespace-nowrap">
                                {tx.advanceStatus === 'settled'
                                  ? 'مسددة بالكامل'
                                  : tx.advanceStatus === 'partial'
                                  ? `مسددة جزئياً (${formatNumber(
                                      tx.advancePaidAmount ?? 0
                                    )} ₪)`
                                  : 'سلفة مفتوحة'}
                                {tx.advanceDueDate
                                  ? ` · استحقاق ${tx.advanceDueDate}`
                                  : ''}
                              </div>
                            )}
                          </td>
                          <td className="px-2.5 py-2.5 text-center text-xs font-semibold text-slate-700 whitespace-nowrap">
                            {tx.advanceType ?? tx.entryCategory}
                          </td>
                          <td className="num-ltr px-2 py-2.5 text-center text-sm font-extrabold text-[#e11d48] whitespace-nowrap">
                            {formatNumber(tx.amount)}
                          </td>
                          <td className="px-2.5 py-2.5 text-center text-xs font-semibold text-slate-600 whitespace-nowrap">
                            {tx.notes || tx.paymentType}
                          </td>
                          <td className="px-1 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => onToggleReviewed?.(tx)}
                              className={`mx-auto flex h-4.5 w-4.5 items-center justify-center rounded-full border transition-colors ${
                                tx.reviewed
                                  ? 'border-[#e11d48] bg-[#e11d48] text-white'
                                  : 'border-slate-400 bg-white text-transparent hover:border-[#e11d48]'
                              }`}
                              aria-label="تحديد كمراجع"
                              title={tx.reviewed ? 'تمت المراجعة' : 'تحديد كمراجع'}
                            >
                              <Check className="h-3 w-3" strokeWidth={3} />
                            </button>
                          </td>
                          <td className="px-2 py-2.5">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEdit(tx)}
                                className="rounded p-1 text-slate-500 hover:bg-sky-50 hover:text-[#0b4a72]"
                                aria-label="تعديل"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDelete(tx)}
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-[#e11d48]"
                                aria-label="حذف"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Outgoing Exact Footer */}
            <div className="mt-auto flex items-center justify-between bg-[#ffe4e6] px-5 py-3 text-sm font-extrabold text-[#be123c]">
              <span>مجموع الصادر الكلي</span>
              <div className="flex items-center gap-5">
                <span className="num-ltr inline-flex items-center gap-1 text-base font-extrabold text-rose-950">
                  {formatNumber(outgoingSum)}
                  <ShekelIcon className="h-4 w-4 text-[#e11d48]" />
                </span>
                <span className="text-xs font-bold text-[#be123c]">
                  {outgoing.length} حركة نشطة
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Unified Chronological Ledger View */
        <div className="overflow-hidden rounded-2xl border border-sky-200/80 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
          {filtered.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm font-medium text-slate-500">
              لا توجد حركات مطابقة للبحث.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-300 bg-sky-50/70 text-xs font-bold text-[#0b4a72]">
                    <th className="w-10 px-3 py-3 text-center">م</th>
                    <th className="w-20 px-3 py-3 text-right">النوع</th>
                    <th className="px-3 py-3 text-right">الاسم / البيان</th>
                    <th className="w-28 px-3 py-3 text-left">المبلغ</th>
                    <th className="px-3 py-3 text-right">نوع الدفعة والسلفة</th>
                    <th className="w-40 px-3 py-3 text-left">التوقيت الدقيق</th>
                    <th className="w-20 px-3 py-3 text-center">إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((tx, idx) => (
                    <tr
                      key={tx.id}
                      className="border-b border-slate-300/80 hover:bg-sky-50/40"
                    >
                      <td className="num-ltr px-3 py-2.5 text-center text-xs font-semibold text-slate-600">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2.5 text-xs font-extrabold">
                        <span
                          className={
                            tx.type === 'incoming'
                              ? 'text-[#059669]'
                              : 'text-[#e11d48]'
                          }
                        >
                          {tx.type === 'incoming' ? 'وارد' : 'صادر'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-extrabold text-slate-900 whitespace-nowrap">
                        {tx.partyName}
                      </td>
                      <td
                        className={`num-ltr px-3 py-2.5 text-left font-extrabold ${
                          tx.type === 'incoming'
                            ? 'text-[#059669]'
                            : 'text-[#e11d48]'
                        }`}
                      >
                        {tx.type === 'incoming' ? '+' : '-'}
                        {formatNumber(tx.amount)} ₪
                      </td>
                      <td className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                        {[tx.paymentType, tx.advanceType, tx.entryCategory]
                          .filter(Boolean)
                          .join(' · ')}
                      </td>
                      <td className="num-ltr px-3 py-2.5 text-left text-xs font-semibold text-slate-600">
                        {formatDateTimeExact(tx.timestamp)}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            className="rounded p-1 text-slate-500 hover:bg-sky-50 hover:text-[#0b4a72]"
                            aria-label="تعديل"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(tx)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-[#e11d48]"
                            aria-label="حذف"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, HandCoins, Plus, SlidersHorizontal } from 'lucide-react';
import type { OptionLists } from '../types/ledger';
import type { TransactionDraft } from './TransactionModal';
import { getTodayDateStr } from '../utils/formatters';

type QuickMode = 'advance' | 'outgoing' | 'incoming';

interface QuickAddBarProps {
  options: OptionLists;
  defaultMode?: QuickMode;
  onQuickAdd: (draft: TransactionDraft) => void;
  onOpenFullModal: (type: 'incoming' | 'outgoing', category?: string) => void;
}

export function QuickAddBar({
  options,
  defaultMode = 'advance',
  onQuickAdd,
  onOpenFullModal,
}: QuickAddBarProps) {
  const [mode, setMode] = useState<QuickMode>(defaultMode);
  const [partyName, setPartyName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [reason, setReason] = useState('');
  const [paymentType, setPaymentType] = useState(
    options.paymentTypes[0] ?? 'نقدي / كاش'
  );
  const [error, setError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const reasonOptions =
    mode === 'advance'
      ? options.advanceTypes
      : mode === 'outgoing'
      ? options.outgoingCategories
      : options.incomingCategories;

  useEffect(() => {
    setReason((curr) =>
      curr && reasonOptions.includes(curr) ? curr : reasonOptions[0] ?? ''
    );
  }, [mode, reasonOptions]);

  useEffect(() => {
    if (!options.paymentTypes.includes(paymentType)) {
      setPaymentType(options.paymentTypes[0] ?? 'نقدي / كاش');
    }
  }, [options.paymentTypes, paymentType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = partyName.trim();
    if (!trimmedName) {
      setError('اكتب الاسم أولاً');
      nameInputRef.current?.focus();
      return;
    }
    const amt = Number(amountStr);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('اكتب مبلغاً صحيحاً');
      return;
    }
    setError(null);

    if (mode === 'advance') {
      onQuickAdd({
        type: 'outgoing',
        partyName: trimmedName,
        amount: amt,
        date: getTodayDateStr(),
        entryCategory: 'سلفة صادرة',
        paymentType,
        advanceType: reason || options.advanceTypes[0] || 'سلفة شخصية',
        advancePaidAmount: 0,
        advanceStatus: 'open',
      });
    } else if (mode === 'outgoing') {
      onQuickAdd({
        type: 'outgoing',
        partyName: trimmedName,
        amount: amt,
        date: getTodayDateStr(),
        entryCategory: reason || options.outgoingCategories[0] || 'مصروفات عامة',
        paymentType,
      });
    } else {
      onQuickAdd({
        type: 'incoming',
        partyName: trimmedName,
        amount: amt,
        date: getTodayDateStr(),
        entryCategory:
          reason || options.incomingCategories[0] || 'خط اشتراك إنترنت',
        paymentType,
      });
    }

    setPartyName('');
    setAmountStr('');
    nameInputRef.current?.focus();
  };

  const isOutgoingSide = mode === 'advance' || mode === 'outgoing';

  return (
    <section
      aria-label="إضافة سريعة"
      className="rounded-2xl border border-sky-200/90 bg-white p-3.5 shadow-[0_2px_10px_rgba(11,74,114,0.05)] sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 lg:flex-row lg:items-center"
      >
        {/* Mode Toggle */}
        <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => {
              setMode('advance');
              setError(null);
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 transition-colors ${
              mode === 'advance'
                ? 'bg-[#e11d48] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <HandCoins className="h-3.5 w-3.5" />
            <span>سلفة</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('outgoing');
              setError(null);
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 transition-colors ${
              mode === 'outgoing'
                ? 'bg-[#e11d48] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            <span>صادر</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('incoming');
              setError(null);
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 transition-colors ${
              mode === 'incoming'
                ? 'bg-[#059669] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowDownLeft className="h-3.5 w-3.5" />
            <span>وارد</span>
          </button>
        </div>

        {/* Inputs Row */}
        <div className="grid flex-1 gap-2.5 sm:grid-cols-12">
          <input
            ref={nameInputRef}
            type="text"
            value={partyName}
            onChange={(e) => {
              setPartyName(e.target.value);
              if (error) setError(null);
            }}
            placeholder={
              mode === 'advance'
                ? 'اسم الشخص (السلفة)...'
                : mode === 'outgoing'
                ? 'المستلم / جهة الصرف...'
                : 'اسم المشترك / البيان...'
            }
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none placeholder:font-medium placeholder:text-slate-400 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15 sm:col-span-4"
          />

          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amountStr}
            onChange={(e) => {
              setAmountStr(e.target.value);
              if (error) setError(null);
            }}
            placeholder="المبلغ ₪"
            className="num-ltr rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-extrabold text-slate-900 outline-none placeholder:font-medium placeholder:text-slate-400 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/15 sm:col-span-2"
          />

          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-label="لإيش دفع / السبب"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-[#0284c7] sm:col-span-3"
          >
            {reasonOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={paymentType}
            onChange={(e) => setPaymentType(e.target.value)}
            aria-label="نوع الدفعة"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-[#0284c7] sm:col-span-3"
          >
            {options.paymentTypes.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {/* Submit + Optional Full Form Button */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="submit"
            className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors lg:flex-none ${
              isOutgoingSide
                ? 'bg-[#e11d48] hover:bg-rose-700'
                : 'bg-[#059669] hover:bg-emerald-700'
            }`}
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            <span>حفظ سريع</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenFullModal(
                isOutgoingSide ? 'outgoing' : 'incoming',
                mode === 'advance' ? 'سلفة صادرة' : reason
              )
            }
            className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50/70 text-[#0b4a72] hover:bg-sky-100"
            title="فتح النموذج التفصيلي الكامل"
            aria-label="فتح النموذج التفصيلي الكامل"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-2 text-xs font-bold text-[#e11d48]">{error}</div>
      )}
    </section>
  );
}

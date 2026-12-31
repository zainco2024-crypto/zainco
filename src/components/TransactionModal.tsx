import { useEffect, useMemo, useState } from 'react';
import { Calculator, Plus, Trash2, X } from 'lucide-react';
import type {
  AdvanceStatus,
  CatalogItem,
  EquipmentLineItem,
  OptionLists,
  Transaction,
  TransactionType,
} from '../types/ledger';
import {
  formatCurrency,
  generateId,
  getTodayDateStr,
} from '../utils/formatters';

export interface TransactionDraft {
  type: TransactionType;
  partyName: string;
  amount: number;
  date: string;
  entryCategory: string;
  paymentType: string;
  advanceType?: string;
  advanceDueDate?: string;
  advancePaidAmount?: number;
  advanceStatus?: AdvanceStatus;
  advanceGuarantor?: string;
  lineItems?: EquipmentLineItem[];
  notes?: string;
}

interface TransactionModalProps {
  open: boolean;
  editingTransaction: Transaction | null;
  initialType?: TransactionType;
  initialAmount?: number;
  initialLineItems?: EquipmentLineItem[];
  initialCategory?: string;
  currentBalance: number;
  catalog: CatalogItem[];
  options: OptionLists;
  onAddOption: (
    kind: keyof OptionLists,
    value: string
  ) => void;
  onAddCatalogItem: (name: string, price: number, unit: string) => CatalogItem;
  onSave: (draft: TransactionDraft, editingId?: string) => void;
  onClose: () => void;
}

export function TransactionModal({
  open,
  editingTransaction,
  initialType = 'incoming',
  initialAmount,
  initialLineItems,
  initialCategory,
  currentBalance,
  catalog,
  options,
  onAddOption,
  onAddCatalogItem,
  onSave,
  onClose,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [partyName, setPartyName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(getTodayDateStr());
  const [entryCategory, setEntryCategory] = useState('');
  const [paymentType, setPaymentType] = useState('');
  const [isAdvance, setIsAdvance] = useState(false);
  const [advanceType, setAdvanceType] = useState('');
  const [advanceDueDate, setAdvanceDueDate] = useState('');
  const [advancePaidStr, setAdvancePaidStr] = useState('0');
  const [advanceStatus, setAdvanceStatus] = useState<AdvanceStatus>('open');
  const [advanceGuarantor, setAdvanceGuarantor] = useState('');
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState<EquipmentLineItem[]>([]);
  const [showCalc, setShowCalc] = useState(false);

  // Quick inline custom option states
  const [newPaymentOpt, setNewPaymentOpt] = useState('');
  const [newAdvanceOpt, setNewAdvanceOpt] = useState('');
  const [newCategoryOpt, setNewCategoryOpt] = useState('');

  // Quick inline add catalog item states
  const [selectedCatalogId, setSelectedCatalogId] = useState('');
  const [calcQty, setCalcQty] = useState('1');
  const [calcUnitPrice, setCalcUnitPrice] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setNewPaymentOpt('');
    setNewAdvanceOpt('');
    setNewCategoryOpt('');
    setNewItemName('');
    setNewItemPrice('');

    if (editingTransaction) {
      setType(editingTransaction.type);
      setPartyName(editingTransaction.partyName);
      setAmountStr(String(editingTransaction.amount));
      setDate(editingTransaction.date);
      setEntryCategory(editingTransaction.entryCategory);
      setPaymentType(editingTransaction.paymentType);
      const adv =
        editingTransaction.type === 'outgoing' &&
        Boolean(
          editingTransaction.advanceType ||
            editingTransaction.entryCategory.includes('سلفة')
        );
      setIsAdvance(adv);
      setAdvanceType(
        editingTransaction.advanceType ?? options.advanceTypes[0] ?? ''
      );
      setAdvanceDueDate(editingTransaction.advanceDueDate ?? '');
      setAdvancePaidStr(String(editingTransaction.advancePaidAmount ?? 0));
      setAdvanceStatus(editingTransaction.advanceStatus ?? 'open');
      setAdvanceGuarantor(editingTransaction.advanceGuarantor ?? '');
      setNotes(editingTransaction.notes ?? '');
      const items = editingTransaction.lineItems ?? [];
      setLineItems(items);
      setShowCalc(items.length > 0);
    } else {
      const nextType = initialType;
      setType(nextType);
      setPartyName('');
      setAmountStr(initialAmount && initialAmount > 0 ? String(initialAmount) : '');
      setDate(getTodayDateStr());
      const defaultCats =
        nextType === 'incoming'
          ? options.incomingCategories
          : options.outgoingCategories;
      setEntryCategory(initialCategory ?? defaultCats[0] ?? '');
      setPaymentType(options.paymentTypes[0] ?? '');
      setIsAdvance(
        nextType === 'outgoing' &&
          (initialCategory?.includes('سلفة') ?? true)
      );
      setAdvanceType(options.advanceTypes[0] ?? '');
      setAdvanceDueDate('');
      setAdvancePaidStr('0');
      setAdvanceStatus('open');
      setAdvanceGuarantor('');
      setNotes('');
      const items = initialLineItems ?? [];
      setLineItems(items);
      setShowCalc(items.length > 0);
    }

    if (catalog.length > 0) {
      setSelectedCatalogId(catalog[0].id);
      setCalcUnitPrice(catalog[0].price > 0 ? String(catalog[0].price) : '');
    }
  }, [open, editingTransaction, initialType, initialAmount, initialLineItems, initialCategory]);

  const categoryOptions =
    type === 'incoming' ? options.incomingCategories : options.outgoingCategories;

  const lineItemsTotal = useMemo(
    () => lineItems.reduce((acc, item) => acc + item.subtotal, 0),
    [lineItems]
  );

  const numericAmount = Number(amountStr) || 0;

  const projectedBalance = useMemo(() => {
    let base = currentBalance;
    if (editingTransaction) {
      base -=
        editingTransaction.type === 'incoming'
          ? editingTransaction.amount
          : -editingTransaction.amount;
    }
    return base + (type === 'incoming' ? numericAmount : -numericAmount);
  }, [currentBalance, editingTransaction, type, numericAmount]);

  if (!open) return null;

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const cats =
      nextType === 'incoming'
        ? options.incomingCategories
        : options.outgoingCategories;
    setEntryCategory(cats[0] ?? '');
    if (nextType === 'incoming') {
      setIsAdvance(false);
    }
  };

  const handleCategoryChange = (value: string) => {
    setEntryCategory(value);
    if (type === 'outgoing' && value.includes('سلفة')) {
      setIsAdvance(true);
    }
  };

  const handleCatalogSelect = (id: string) => {
    setSelectedCatalogId(id);
    const found = catalog.find((c) => c.id === id);
    if (found) {
      setCalcUnitPrice(found.price > 0 ? String(found.price) : '');
    }
  };

  const handleAddLineItem = () => {
    const found = catalog.find((c) => c.id === selectedCatalogId);
    if (!found) return;
    const qty = Math.max(1, Number(calcQty) || 1);
    const price = Number(calcUnitPrice);
    if (!Number.isFinite(price) || price <= 0) {
      setError('يرجى إدخال سعر صحيح للبند قبل إضافته للحسبة.');
      return;
    }
    setError(null);
    const nextItem: EquipmentLineItem = {
      itemId: found.id,
      name: found.name,
      unitPrice: price,
      quantity: qty,
      subtotal: qty * price,
    };
    const nextList = [...lineItems, nextItem];
    setLineItems(nextList);
    const sum = nextList.reduce((acc, i) => acc + i.subtotal, 0);
    setAmountStr(String(sum));
    if (type === 'incoming' && options.incomingCategories.includes('مبيعات أجهزة وقطع')) {
      setEntryCategory('مبيعات أجهزة وقطع');
    }
  };

  const handleRemoveLineItem = (idx: number) => {
    const nextList = lineItems.filter((_, i) => i !== idx);
    setLineItems(nextList);
    if (nextList.length > 0) {
      setAmountStr(String(nextList.reduce((acc, i) => acc + i.subtotal, 0)));
    }
  };

  const handleCreateCustomCatalogItem = () => {
    const trimmed = newItemName.trim();
    if (!trimmed) return;
    const price = Math.max(0, Number(newItemPrice) || 0);
    const created = onAddCatalogItem(trimmed, price, 'قطعة');
    setSelectedCatalogId(created.id);
    setCalcUnitPrice(price > 0 ? String(price) : '');
    setNewItemName('');
    setNewItemPrice('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = partyName.trim();
    if (!trimmedName) {
      setError('يرجى إدخال اسم المشترك أو المستلم أو جهة الصرف.');
      return;
    }
    const amt = Number(amountStr);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    if (!paymentType.trim()) {
      setError('يرجى اختيار نوع الدفعة.');
      return;
    }

    const paidAmt = isAdvance
      ? Math.min(amt, Math.max(0, Number(advancePaidStr) || 0))
      : undefined;

    let computedStatus: AdvanceStatus | undefined = undefined;
    if (type === 'outgoing' && isAdvance) {
      if (paidAmt !== undefined && paidAmt >= amt) {
        computedStatus = 'settled';
      } else if (paidAmt !== undefined && paidAmt > 0) {
        computedStatus = 'partial';
      } else {
        computedStatus = advanceStatus;
      }
    }

    onSave(
      {
        type,
        partyName: trimmedName,
        amount: amt,
        date,
        entryCategory: entryCategory || categoryOptions[0] || 'عام',
        paymentType,
        advanceType:
          type === 'outgoing' && isAdvance
            ? advanceType || options.advanceTypes[0]
            : undefined,
        advanceDueDate:
          type === 'outgoing' && isAdvance && advanceDueDate
            ? advanceDueDate
            : undefined,
        advancePaidAmount:
          type === 'outgoing' && isAdvance ? paidAmt : undefined,
        advanceStatus: computedStatus,
        advanceGuarantor:
          type === 'outgoing' && isAdvance && advanceGuarantor.trim()
            ? advanceGuarantor.trim()
            : undefined,
        lineItems: lineItems.length > 0 ? lineItems : undefined,
        notes: notes.trim() || undefined,
      },
      editingTransaction?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-[1px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="my-4 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2
            id="tx-modal-title"
            className="text-lg font-bold text-slate-900"
          >
            {editingTransaction ? 'تعديل الحركة المالية' : 'تسجيل حركة مالية جديدة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* Incoming / Outgoing Segmented Switch */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => handleTypeSwitch('incoming')}
              className={`rounded-lg py-2.5 text-sm font-extrabold transition-colors ${
                type === 'incoming'
                  ? 'bg-[#059669] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              وارد (إدخال على الصندوق)
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('outgoing')}
              className={`rounded-lg py-2.5 text-sm font-extrabold transition-colors ${
                type === 'outgoing'
                  ? 'bg-[#e11d48] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              صادر (دفع / سلفة / مصروف)
            </button>
          </div>

          {/* Primary fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {type === 'incoming'
                  ? 'اسم المشترك / البيان'
                  : 'المستلم / جهة الصرف / البيان'}
              </label>
              <input
                type="text"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder={
                  type === 'incoming'
                    ? 'مثال: أحمد علي - البيت'
                    : 'مثال: سلفة فلان / شراء راوترات'
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                المبلغ (₪)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0"
                className="num-ltr w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base font-bold text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                التاريخ
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="num-ltr w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
              />
            </div>
          </div>

          {/* Entry Category & Payment Type (interactive + add custom) */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                نوع الحركة / الفئة
              </label>
              <select
                value={entryCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-700"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  type="text"
                  value={newCategoryOpt}
                  onChange={(e) => setNewCategoryOpt(e.target.value)}
                  placeholder="إضافة فئة جديدة..."
                  className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs outline-none focus:border-teal-700 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newCategoryOpt.trim();
                    if (!val) return;
                    const key =
                      type === 'incoming'
                        ? 'incomingCategories'
                        : 'outgoingCategories';
                    onAddOption(key, val);
                    setEntryCategory(val);
                    setNewCategoryOpt('');
                  }}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50"
                >
                  + إضافة
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                نوع الدفعة (اختيار تفاعلي)
              </label>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-700"
              >
                {options.paymentTypes.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  type="text"
                  value={newPaymentOpt}
                  onChange={(e) => setNewPaymentOpt(e.target.value)}
                  placeholder="إضافة نوع دفعة..."
                  className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs outline-none focus:border-teal-700 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newPaymentOpt.trim();
                    if (!val) return;
                    onAddOption('paymentTypes', val);
                    setPaymentType(val);
                    setNewPaymentOpt('');
                  }}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50"
                >
                  + إضافة
                </button>
              </div>
            </div>
          </div>

          {/* Outgoing Advance Details Section */}
          {type === 'outgoing' && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4">
              <div className="flex items-center justify-between">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-rose-900">
                  <input
                    type="checkbox"
                    checked={isAdvance}
                    onChange={(e) => setIsAdvance(e.target.checked)}
                    className="h-4 w-4 rounded border-rose-300 accent-rose-800"
                  />
                  هذه الحركة عبارة عن سلفة (إظهار تفاصيل السلفة)
                </label>
              </div>

              {isAdvance && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      نوع السلفة (اختيار تفاعلي)
                    </label>
                    <select
                      value={advanceType}
                      onChange={(e) => setAdvanceType(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-rose-800"
                    >
                      {options.advanceTypes.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <div className="mt-1.5 flex gap-1.5">
                      <input
                        type="text"
                        value={newAdvanceOpt}
                        onChange={(e) => setNewAdvanceOpt(e.target.value)}
                        placeholder="إضافة نوع سلفة..."
                        className="flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs outline-none focus:border-rose-800"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = newAdvanceOpt.trim();
                          if (!val) return;
                          onAddOption('advanceTypes', val);
                          setAdvanceType(val);
                          setNewAdvanceOpt('');
                        }}
                        className="rounded-md border border-rose-200 bg-white px-2 py-1 text-xs font-medium text-rose-800 hover:bg-rose-50"
                      >
                        + إضافة
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      حالة السلفة
                    </label>
                    <select
                      value={advanceStatus}
                      onChange={(e) =>
                        setAdvanceStatus(e.target.value as AdvanceStatus)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-rose-800"
                    >
                      <option value="open">مفتوحة (غير مسددة)</option>
                      <option value="partial">مسددة جزئياً</option>
                      <option value="settled">مسددة بالكامل</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      المبلغ المسدّد منها حتى الآن (₪)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={advancePaidStr}
                      onChange={(e) => setAdvancePaidStr(e.target.value)}
                      className="num-ltr w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-rose-800"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      تاريخ الاستحقاق المتوقع (اختياري)
                    </label>
                    <input
                      type="date"
                      value={advanceDueDate}
                      onChange={(e) => setAdvanceDueDate(e.target.value)}
                      className="num-ltr w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-rose-800"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      الكفيل / المرجع / سبب السلفة (اختياري)
                    </label>
                    <input
                      type="text"
                      value={advanceGuarantor}
                      onChange={(e) => setAdvanceGuarantor(e.target.value)}
                      placeholder="مثال: اسم الكفيل أو رقم الهاتف أو السبب"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-rose-800"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Fast Equipment & Parts Calculator */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70">
            <button
              type="button"
              onClick={() => setShowCalc((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-slate-800"
            >
              <span className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-teal-700" />
                حاسبة الأجهزة والقطع (ريسيفر، راوتر، مقوي، أدابتر POE، قطع)
              </span>
              <span className="text-xs font-medium text-teal-700">
                {showCalc ? 'إخفاء' : 'فتح الحاسبة'}
              </span>
            </button>

            {showCalc && (
              <div className="space-y-3 border-t border-slate-200 p-4">
                <div className="grid gap-2 sm:grid-cols-12">
                  <select
                    value={selectedCatalogId}
                    onChange={(e) => handleCatalogSelect(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm sm:col-span-5"
                  >
                    {catalog.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                        {item.price > 0 ? ` (${item.price} ₪)` : ''}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={calcUnitPrice}
                    onChange={(e) => setCalcUnitPrice(e.target.value)}
                    placeholder="سعر الوحدة ₪"
                    className="num-ltr rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm sm:col-span-3"
                  />
                  <input
                    type="number"
                    min="1"
                    value={calcQty}
                    onChange={(e) => setCalcQty(e.target.value)}
                    placeholder="الكمية"
                    className="num-ltr rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm sm:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={handleAddLineItem}
                    className="flex items-center justify-center gap-1 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 sm:col-span-2"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    إضافة
                  </button>
                </div>

                {/* Add brand-new manual item directly */}
                <div className="flex flex-col gap-2 rounded-lg border border-dashed border-slate-300 bg-white p-2.5 sm:flex-row">
                  <input
                    type="text"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="إضافة بند تسعير جديد يدوياً (مثال: كابل شبكة)..."
                    className="flex-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-700"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(e.target.value)}
                    placeholder="السعر الافتراضي ₪"
                    className="num-ltr w-32 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-700"
                  />
                  <button
                    type="button"
                    onClick={handleCreateCustomCatalogItem}
                    className="rounded-md border border-teal-700 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                  >
                    حفظ البند
                  </button>
                </div>

                {lineItems.length > 0 && (
                  <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                    {lineItems.map((li, idx) => (
                      <div
                        key={`${li.itemId}_${idx}_${generateId('k').slice(-4)}`}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-slate-900">
                            {li.name}
                          </span>
                          <span className="mx-2 text-slate-400">·</span>
                          <span className="num-ltr text-slate-600">
                            {li.quantity} × {formatCurrency(li.unitPrice)}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="num-ltr font-bold text-slate-900">
                            {formatCurrency(li.subtotal)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveLineItem(idx)}
                            className="text-slate-400 hover:text-rose-700"
                            aria-label="حذف البند"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="flex items-center justify-between bg-slate-50 px-3 py-2 text-xs font-bold">
                      <span>إجمالي البنود المحسوبة</span>
                      <span className="num-ltr text-teal-700">
                        {formatCurrency(lineItemsTotal)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              ملاحظات إضافية (اختياري)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أي تفاصيل إضافية للحركة المالية..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
            />
          </div>

          {/* Live Projected Balance Preview */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-sm">
            <span className="font-semibold text-[#0b4a72]">
              الرصيد الحالي:{' '}
              <strong className="num-ltr">{formatCurrency(currentBalance)}</strong>
            </span>
            <span className="font-extrabold text-[#0b4a72]">
              الرصيد المتوقع بعد الحفظ:{' '}
              <span
                className={`num-ltr ${
                  projectedBalance < 0 ? 'text-[#e11d48]' : 'text-[#059669]'
                }`}
              >
                {formatCurrency(projectedBalance)}
              </span>
            </span>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-900">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className={`rounded-xl px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors ${
                type === 'incoming'
                  ? 'bg-[#059669] hover:bg-emerald-700'
                  : 'bg-[#e11d48] hover:bg-rose-700'
              }`}
            >
              {editingTransaction ? 'حفظ التعديل ونسخة احتياطية' : 'حفظ الحركة ونسخة احتياطية'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

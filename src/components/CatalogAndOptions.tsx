import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calculator,
  CreditCard,
  HandCoins,
  Plus,
  ReceiptText,
  Trash2,
  Wallet,
} from 'lucide-react';
import type {
  CatalogItem,
  EquipmentLineItem,
  OptionLists,
  TransactionType,
} from '../types/ledger';
import { formatCurrency } from '../utils/formatters';
import { getCatalogItemIcon, ShekelIcon } from './DomainIcons';

interface CatalogAndOptionsProps {
  catalog: CatalogItem[];
  options: OptionLists;
  currentBalance: number;
  onUpdatePrice: (id: string, price: number) => void;
  onAddCatalogItem: (name: string, price: number, unit: string) => CatalogItem;
  onDeleteCatalogItem: (item: CatalogItem) => void;
  onAddOption: (kind: keyof OptionLists, value: string) => void;
  onRemoveOption: (kind: keyof OptionLists, value: string) => void;
  onSendCalcToTransaction: (
    type: TransactionType,
    amount: number,
    lineItems: EquipmentLineItem[],
    category: string
  ) => void;
}

export function CatalogAndOptions({
  catalog,
  options,
  currentBalance,
  onUpdatePrice,
  onAddCatalogItem,
  onDeleteCatalogItem,
  onAddOption,
  onRemoveOption,
  onSendCalcToTransaction,
}: CatalogAndOptionsProps) {
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newUnit, setNewUnit] = useState('قطعة');

  // Quick calculator quantities keyed by catalog item id
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [manualAdjustment, setManualAdjustment] = useState('');

  // Editable option inputs
  const [optionInputs, setOptionInputs] = useState<Record<keyof OptionLists, string>>({
    paymentTypes: '',
    advanceTypes: '',
    incomingCategories: '',
    outgoingCategories: '',
  });

  const calcItems: EquipmentLineItem[] = useMemo(() => {
    const items: EquipmentLineItem[] = [];
    for (const item of catalog) {
      const qty = quantities[item.id] ?? 0;
      if (qty > 0) {
        items.push({
          itemId: item.id,
          name: item.name,
          unitPrice: item.price,
          quantity: qty,
          subtotal: qty * item.price,
        });
      }
    }
    return items;
  }, [catalog, quantities]);

  const itemsTotal = useMemo(
    () => calcItems.reduce((acc, i) => acc + i.subtotal, 0),
    [calcItems]
  );

  const manualNum = Number(manualAdjustment) || 0;
  const grandTotal = Math.max(0, itemsTotal + manualNum);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const price = Math.max(0, Number(newPrice) || 0);
    onAddCatalogItem(trimmed, price, newUnit.trim() || 'قطعة');
    setNewName('');
    setNewPrice('');
    setNewUnit('قطعة');
  };

  const optionSections: Array<{
    key: keyof OptionLists;
    title: string;
    placeholder: string;
    icon: typeof CreditCard;
    toneClass: string;
  }> = [
    {
      key: 'paymentTypes',
      title: 'خيارات نوع الدفعة',
      placeholder: 'مثال: دفع عبر البنك الإسلامي...',
      icon: CreditCard,
      toneClass: 'bg-sky-100 text-[#0b4a72]',
    },
    {
      key: 'advanceTypes',
      title: 'خيارات نوع السلفة',
      placeholder: 'مثال: سلفة طارئة، سلفة سيارة...',
      icon: HandCoins,
      toneClass: 'bg-[#fff1f2] text-[#e11d48]',
    },
    {
      key: 'incomingCategories',
      title: 'خيارات الإدخال على الصندوق (الوارد)',
      placeholder: 'مثال: خط اشتراك جديد، إيداع رأسمال...',
      icon: ReceiptText,
      toneClass: 'bg-[#ecfdf5] text-[#059669]',
    },
    {
      key: 'outgoingCategories',
      title: 'خيارات الصرف والدفع (الصادر)',
      placeholder: 'مثال: صيانة أبراج، إيجار...',
      icon: Wallet,
      toneClass: 'bg-sky-100 text-[#0284c7]',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Equipment & Parts Pricing Catalog */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-7">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">
              قائمة أسعار الأجهزة والقطع والبنود المخصصة
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              عدّل الأسعار مباشرة أو أضف بنوداً جديدة يدوياً. تُحفظ نسخة احتياطية
              تلقائياً عند كل تعديل.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-2.5 text-right">البند</th>
                  <th className="w-24 px-3 py-2.5 text-center">الوحدة</th>
                  <th className="w-36 px-3 py-2.5 text-center">السعر (₪)</th>
                  <th className="w-28 px-3 py-2.5 text-center">كمية بالحاسبة</th>
                  <th className="w-14 px-2 py-2.5 text-center">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {catalog.map((item) => {
                  const qty = quantities[item.id] ?? 0;
                  const ItemIcon = getCatalogItemIcon(item.name);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5 font-bold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-teal-700">
                            <ItemIcon className="h-4 w-4" />
                          </span>
                          <span>{item.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center text-xs text-slate-500">
                        {item.unit}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.price}
                          onChange={(e) =>
                            onUpdatePrice(
                              item.id,
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="num-ltr w-28 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-center text-sm font-semibold text-slate-900 outline-none focus:border-teal-700"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="inline-flex items-center rounded-md border border-slate-200 bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              setQuantities((prev) => ({
                                ...prev,
                                [item.id]: Math.max(0, (prev[item.id] ?? 0) - 1),
                              }))
                            }
                            className="px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100"
                          >
                            −
                          </button>
                          <span className="num-ltr min-w-[28px] text-center text-xs font-semibold">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQuantities((prev) => ({
                                ...prev,
                                [item.id]: (prev[item.id] ?? 0) + 1,
                              }))
                            }
                            className="px-2 py-1 text-xs font-bold text-teal-700 hover:bg-teal-50"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => onDeleteCatalogItem(item)}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-800"
                          aria-label={`حذف ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Add Manual Item Form */}
          <form
            onSubmit={handleAddItem}
            className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 p-4 sm:flex-row"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="اسم بند جديد (مثال: سعر كابل، سعر تركيب...)"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-700"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="السعر ₪"
              className="num-ltr w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-700"
            />
            <input
              type="text"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              placeholder="الوحدة"
              className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-700"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0b4a72] px-4 py-2 text-xs font-bold text-white hover:bg-[#0284c7]"
            >
              <Plus className="h-4 w-4" />
              إضافة بند
            </button>
          </form>
        </section>

        {/* Fast Standalone Calculator */}
        <section className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-teal-700" />
                <h2 className="text-base font-bold text-slate-900">
                  الحاسبة المالية السريعة
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuantities({});
                  setManualAdjustment('');
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                تصفير
              </button>
            </div>

            <div className="space-y-4 p-5">
              {calcItems.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
                  استخدم أزرار (+) بجانب الأجهزة أو القطع لإضافتها للحسبة الفورية.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {calcItems.map((li) => (
                    <div
                      key={li.itemId}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-slate-900">
                        {li.name}{' '}
                        <span className="num-ltr text-slate-500">
                          ({li.quantity} × {formatCurrency(li.unitPrice)})
                        </span>
                      </span>
                      <span className="num-ltr font-bold text-slate-900">
                        {formatCurrency(li.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  مبلغ إضافي أو خصم يدوي (₪)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={manualAdjustment}
                  onChange={(e) => setManualAdjustment(e.target.value)}
                  placeholder="مثال: 50 (أو -20 لخصم)"
                  className="num-ltr w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-700"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-sky-200 bg-sky-50/80 p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#0b4a72]">
                  <span>إجمالي الحسبة</span>
                  <span className="num-ltr inline-flex items-center gap-1 text-xl font-extrabold text-[#0b4a72]">
                    {formatCurrency(grandTotal)}
                    <ShekelIcon className="h-4 w-4 text-[#0284c7]" />
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-sky-200/70 pt-2 text-xs font-semibold text-slate-700">
                  <span>إذا تم إدخالها كوارد سيصبح الرصيد</span>
                  <span className="num-ltr font-extrabold text-[#059669]">
                    {formatCurrency(currentBalance + grandTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>إذا تم صرفها كصادر سيصبح الرصيد</span>
                  <span className="num-ltr font-extrabold text-[#e11d48]">
                    {formatCurrency(currentBalance - grandTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 p-4">
            <button
              type="button"
              disabled={grandTotal <= 0}
              onClick={() =>
                onSendCalcToTransaction(
                  'incoming',
                  grandTotal,
                  calcItems,
                  'مبيعات أجهزة وقطع'
                )
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#059669] px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-45"
            >
              <ArrowDownLeft className="h-4 w-4" />
              تسجيل كوارد
            </button>
            <button
              type="button"
              disabled={grandTotal <= 0}
              onClick={() =>
                onSendCalcToTransaction(
                  'outgoing',
                  grandTotal,
                  calcItems,
                  'شراء أجهزة وقطع'
                )
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#e11d48] px-3 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-45"
            >
              <ArrowUpRight className="h-4 w-4" />
              تسجيل كصادر
            </button>
          </div>
        </section>
      </div>

      {/* Editable Dropdown Option Lists */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-bold text-slate-900">
          إدارة الخيارات التفاعلية (أنواع الدفعات، السلف، والفئات)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          أضف أو احذف الخيارات التي تظهر لك عند تسجيل حركة جديدة أو سلفة.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {optionSections.map((sec) => {
            const SecIcon = sec.icon;
            return (
              <div
                key={sec.key}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${sec.toneClass}`}
                  >
                    <SecIcon className="h-4 w-4" />
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    {sec.title}
                  </h3>
                </div>

              <div className="mt-3 divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
                {options[sec.key].map((opt) => (
                  <div
                    key={opt}
                    className="flex items-center justify-between px-3 py-1.5 text-xs"
                  >
                    <span className="text-slate-800">{opt}</span>
                    {options[sec.key].length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveOption(sec.key, opt)}
                        className="text-slate-400 hover:text-rose-700"
                        aria-label={`حذف ${opt}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={optionInputs[sec.key]}
                  onChange={(e) =>
                    setOptionInputs((prev) => ({
                      ...prev,
                      [sec.key]: e.target.value,
                    }))
                  }
                  placeholder={sec.placeholder}
                  className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = optionInputs[sec.key].trim();
                    if (!val) return;
                    onAddOption(sec.key, val);
                    setOptionInputs((prev) => ({ ...prev, [sec.key]: '' }));
                  }}
                  className="rounded-md bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  إضافة
                </button>
              </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

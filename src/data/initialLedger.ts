import type { CatalogItem, OptionLists, Transaction } from '../types/ledger';

export const DEFAULT_CATALOG: CatalogItem[] = [
  {
    id: 'cat_receiver',
    name: 'سعر ريسيفر',
    price: 0,
    category: 'equipment',
    unit: 'جهاز',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'cat_router',
    name: 'سعر راوتر',
    price: 0,
    category: 'equipment',
    unit: 'جهاز',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'cat_extender',
    name: 'سعر مقوي',
    price: 0,
    category: 'equipment',
    unit: 'جهاز',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'cat_poe',
    name: 'سعر أدابتر POE',
    price: 0,
    category: 'equipment',
    unit: 'قطعة',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'cat_parts',
    name: 'سعر قطع',
    price: 0,
    category: 'parts',
    unit: 'قطعة',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

export const DEFAULT_OPTIONS: OptionLists = {
  paymentTypes: [
    'نقدي / كاش',
    'حوالة بنكية',
    'بيت / Bit',
    'شيك',
    'دفعة جزئية',
    'دفعة مقدمة',
    'آجل / ذمة',
  ],
  advanceTypes: [
    'سلفة شخصية',
    'سلفة مستشفى / طارئة',
    'سلفة صيانة ومعدات',
    'سلفة مشتريات',
    'سلفة تشغيلية',
    'سلفة راتب',
    'سلفة خط اشتراك',
  ],
  incomingCategories: [
    'خط اشتراك إنترنت',
    'مبيعات أجهزة وقطع',
    'إدخال يدوي على الصندوق',
    'تسديد سلفة',
    'دفعة تركيب وصيانة',
    'أخرى (وارد)',
  ],
  outgoingCategories: [
    'سلفة صادرة',
    'شراء أجهزة وقطع',
    'مصروفات صيانة وتشغيل',
    'مصروفات عامة',
    'سحب يدوي من الصندوق',
    'أخرى (صادر)',
  ],
};

/**
 * Baseline ledger imported strictly upon explicit user action
 * from the attached file "صندوق_خمايسة 2026 (1).html":
 * - 18 incoming rows totaling 1,198 ₪
 * - 1 outgoing row totaling 1,066 ₪
 * - Remaining balance: 132 ₪
 */
export function buildBaselineTransactions(): Transaction[] {
  const baseDate = '2026-01-01';
  const incomingRows: Array<[string, number]> = [
    ['اثار علي لحلوح - البيت', 53],
    ['انتصار عطية موسى - البيت', 50],
    ['ابراهيم نصري خمايسة - البيت', 100],
    ['حلمي حسن تركمان - البيت', 135],
    ['عبدالله عصام فوزي السعدي - البيت', 20],
    ['مجد مصطفى حنون - البيت', 120],
    ['هيثم حافظ يحيى - البيت', 100],
    ['يزن عاكف حواشين - البيت', 75],
    ['عبدالكريم مصطفى اغباريه - البيت', 50],
    ['هديل عبدالوهاب عروق - البيت', 50],
    ['عبدالله عصام فوزي السعدي - البيت', 20],
    ['شجاع فيصل عرسان - البيت', 75],
    ['ايمن احمد شلبي - البيت', 50],
    ['محمود طلال جلامنة - البيت', 50],
    ['محمد رائد عامر2 - عمارة', 50],
    ['عبدالله احمد العلامة - البيت', 50],
    ['نجود عبدالله كايد - البيت', 100],
    ['محمد ابراهيم ابوزاغه - البيت', 50],
  ];

  const txs: Transaction[] = incomingRows.map(([name, amount], idx) => ({
    id: `base_in_${idx + 1}`,
    type: 'incoming',
    partyName: name,
    amount,
    date: baseDate,
    timestamp: new Date(Date.UTC(2026, 0, 1, 8, idx, 0)).toISOString(),
    entryCategory: 'خط اشتراك إنترنت',
    paymentType: 'نقدي / كاش',
  }));

  txs.push({
    id: 'base_out_1',
    type: 'outgoing',
    partyName: 'سلف خمايسة وقت المستشفى',
    amount: 1066,
    date: baseDate,
    timestamp: new Date(Date.UTC(2026, 0, 1, 9, 0, 0)).toISOString(),
    entryCategory: 'سلفة صادرة',
    paymentType: 'نقدي / كاش',
    advanceType: 'سلفة مستشفى / طارئة',
    advancePaidAmount: 0,
    advanceStatus: 'open',
  });

  return txs;
}

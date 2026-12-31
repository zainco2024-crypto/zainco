import {
  Banknote,
  Briefcase,
  CircleCheck,
  Clock,
  CreditCard,
  FileSignature,
  HandCoins,
  HeartPulse,
  Landmark,
  Package,
  PlugZap,
  ReceiptText,
  Router,
  ShoppingBag,
  Smartphone,
  Tv,
  Wallet,
  Wifi,
  Wrench,
} from 'lucide-react';

interface ShekelIconProps {
  className?: string;
}

/** Clean geometric Israeli Shekel (₪) vector icon matching Lucide stroke weight */
export function ShekelIcon({ className = 'h-5 w-5' }: ShekelIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 19V6a1 1 0 0 1 1-1h4a4 4 0 0 1 4 4v5" />
      <path d="M19 5v13a1 1 0 0 1-1 1h-4a4 4 0 0 1-4-4v-5" />
    </svg>
  );
}

export function getCatalogItemIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes('ريسيفر')) return Tv;
  if (n.includes('راوتر')) return Router;
  if (n.includes('مقوي')) return Wifi;
  if (n.includes('poe') || n.includes('أدابتر') || n.includes('ادابتر')) return PlugZap;
  if (n.includes('قطع')) return Wrench;
  return Package;
}

export function getPaymentIcon(paymentType: string) {
  const p = paymentType.toLowerCase();
  if (p.includes('كاش') || p.includes('نقد')) return Banknote;
  if (p.includes('حوالة') || p.includes('بنك')) return Landmark;
  if (p.includes('بيت') || p.includes('bit')) return Smartphone;
  if (p.includes('شيك')) return FileSignature;
  if (p.includes('جزئ') || p.includes('مقدم')) return Clock;
  if (p.includes('آجل') || p.includes('ذمة')) return CreditCard;
  return ReceiptText;
}

export function getAdvanceIcon(advanceType?: string) {
  const a = (advanceType ?? '').toLowerCase();
  if (a.includes('مستشفى') || a.includes('طارئ') || a.includes('صحي')) return HeartPulse;
  if (a.includes('صيانة') || a.includes('معدات') || a.includes('جهاز')) return Wrench;
  if (a.includes('مشتريات')) return ShoppingBag;
  if (a.includes('تشغيل')) return Briefcase;
  if (a.includes('اشتراك')) return Wifi;
  if (a.includes('راتب')) return Banknote;
  return HandCoins;
}

export function getCategoryIcon(category: string, type: 'incoming' | 'outgoing') {
  const c = category.toLowerCase();
  if (c.includes('سلفة') && type === 'outgoing') return HandCoins;
  if (c.includes('تسديد')) return CircleCheck;
  if (c.includes('اشتراك')) return ReceiptText;
  if (c.includes('أجهزة') || c.includes('قطع')) return Router;
  if (c.includes('صيانة')) return Wrench;
  if (c.includes('إدخال') || c.includes('صندوق')) return Wallet;
  return type === 'incoming' ? ReceiptText : Banknote;
}

import {
  ArrowDownLeft,
  ArrowUpRight,
  HandCoins,
  Router,
  Wallet,
} from 'lucide-react';
import type { LedgerSummary } from '../types/ledger';
import { formatNumber, getBalanceStatus } from '../utils/formatters';
import { ShekelIcon } from './DomainIcons';

interface KpiSummaryProps {
  summary: LedgerSummary;
}

export function KpiSummary({ summary }: KpiSummaryProps) {
  const status = getBalanceStatus(summary.balance);

  return (
    <section
      aria-label="ملخص أرصدة الصندوق"
      className="overflow-hidden rounded-2xl border border-sky-200/80 bg-white shadow-[0_2px_10px_rgba(11,74,114,0.05)]"
    >
      <div className="grid grid-cols-1 divide-y divide-sky-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x lg:divide-x-reverse">
        {/* Total Incoming (Exact Emerald #059669) */}
        <div className="p-5 sm:border-b sm:border-sky-100 lg:border-b-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-700">
              إجمالي الوارد (المقبوضات)
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white shadow-sm">
              <ArrowDownLeft className="h-[18px] w-[18px]" strokeWidth={2.5} />
            </span>
          </div>
          <div className="num-ltr mt-2 flex items-center justify-end gap-1.5 text-2xl font-extrabold text-[#059669]">
            <span>{formatNumber(summary.totalIn)}</span>
            <ShekelIcon className="h-5 w-5" />
          </div>
          <div className="mt-1.5 text-xs font-bold text-slate-500">
            {summary.incomingCount} حركة نشطة
          </div>
        </div>

        {/* Total Outgoing (Exact Crimson #E11D48) */}
        <div className="p-5 sm:border-b sm:border-r sm:border-sky-100 lg:border-b-0 lg:border-r-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-700">
              إجمالي الصادر (المصروفات)
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e11d48] text-white shadow-sm">
              <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={2.5} />
            </span>
          </div>
          <div className="num-ltr mt-2 flex items-center justify-end gap-1.5 text-2xl font-extrabold text-[#e11d48]">
            <span>{formatNumber(summary.totalOut)}</span>
            <ShekelIcon className="h-5 w-5" />
          </div>
          <div className="mt-1.5 text-xs font-bold text-slate-500">
            {summary.outgoingCount} حركة نشطة
          </div>
        </div>

        {/* Remaining Balance (Zain Blue Focal Highlight) */}
        <div className="bg-gradient-to-l from-[#e0f2fe] to-[#f0f9ff] p-5 sm:border-b sm:border-sky-100 lg:border-b-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#0b4a72]">
              الرصيد المتبقي بالصندوق
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0b4a72] text-white shadow-sm">
              <Wallet className="h-[18px] w-[18px]" />
            </span>
          </div>
          <div className="num-ltr mt-2 flex items-center justify-end gap-1.5 text-2xl font-extrabold text-[#0b4a72]">
            <span>{formatNumber(summary.balance)}</span>
            <ShekelIcon className="h-5 w-5 text-[#0284c7]" />
          </div>
          <div
            className={`mt-1.5 text-xs font-extrabold ${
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

        {/* Open Advances */}
        <div className="p-5 sm:border-r sm:border-sky-100 lg:border-r-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-700">
              السلف المفتوحة القائمة
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-[#0b4a72]">
              <HandCoins className="h-[18px] w-[18px]" />
            </span>
          </div>
          <div className="num-ltr mt-2 flex items-center justify-end gap-1.5 text-2xl font-extrabold text-slate-900">
            <span>{formatNumber(summary.openAdvancesTotal)}</span>
            <ShekelIcon className="h-5 w-5 text-[#0284c7]" />
          </div>
          <div className="mt-1.5 text-xs font-bold text-slate-500">
            {summary.openAdvancesCount} سلفة غير مسددة بالكامل
          </div>
        </div>

        {/* Equipment Sales */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-700">
              مبيعات الأجهزة والقطع
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-[#0284c7]">
              <Router className="h-[18px] w-[18px]" />
            </span>
          </div>
          <div className="num-ltr mt-2 flex items-center justify-end gap-1.5 text-2xl font-extrabold text-slate-900">
            <span>{formatNumber(summary.equipmentSalesTotal)}</span>
            <ShekelIcon className="h-5 w-5 text-[#0284c7]" />
          </div>
          <div className="mt-1.5 text-xs font-bold text-slate-500">
            محصّل السلف:{' '}
            <span className="num-ltr font-extrabold text-[#059669]">
              {formatNumber(summary.settledAdvancesTotal)} ₪
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

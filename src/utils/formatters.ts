import type { LedgerSummary, Transaction } from '../types/ledger';

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatCurrency(value: number): string {
  return `${formatNumber(value)} ₪`;
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateTimeExact(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
}

export function formatTimeOnly(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatFileTimestamp(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${d}_${hh}-${mm}-${ss}`;
}

export function formatBytes(bytes?: string | number): string {
  if (!bytes) return '—';
  const num = typeof bytes === 'string' ? Number(bytes) : bytes;
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export function computeSummary(transactions: Transaction[]): LedgerSummary {
  let totalIn = 0;
  let totalOut = 0;
  let incomingCount = 0;
  let outgoingCount = 0;
  let openAdvancesTotal = 0;
  let openAdvancesCount = 0;
  let settledAdvancesTotal = 0;
  let equipmentSalesTotal = 0;

  for (const tx of transactions) {
    const amt = Number.isFinite(tx.amount) ? tx.amount : 0;
    if (tx.type === 'incoming') {
      totalIn += amt;
      incomingCount += 1;
      if (tx.lineItems && tx.lineItems.length > 0) {
        equipmentSalesTotal += amt;
      }
    } else {
      totalOut += amt;
      outgoingCount += 1;
      if (tx.advanceType) {
        const paid = Math.min(amt, Math.max(0, tx.advancePaidAmount ?? 0));
        const remaining = amt - paid;
        if (tx.advanceStatus === 'settled' || remaining <= 0) {
          settledAdvancesTotal += amt;
        } else {
          openAdvancesTotal += remaining;
          openAdvancesCount += 1;
          settledAdvancesTotal += paid;
        }
      }
    }
  }

  return {
    totalIn,
    totalOut,
    balance: totalIn - totalOut,
    incomingCount,
    outgoingCount,
    openAdvancesTotal,
    openAdvancesCount,
    settledAdvancesTotal,
    equipmentSalesTotal,
  };
}

export function getBalanceStatus(balance: number): {
  label: string;
  tone: 'positive' | 'zero' | 'negative';
} {
  if (balance > 0) {
    return { label: 'يوجد رصيد نقدي بالصندوق', tone: 'positive' };
  }
  if (balance === 0) {
    return { label: 'الصندوق متوازن بالكامل', tone: 'zero' };
  }
  return { label: 'يوجد عجز نقدي بالصندوق', tone: 'negative' };
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function isAdvanceTransaction(tx: Transaction): boolean {
  return (
    tx.type === 'outgoing' &&
    Boolean(tx.advanceType || tx.entryCategory.includes('سلفة'))
  );
}

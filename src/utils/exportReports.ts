import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import type { ActivityLogEntry, LedgerSnapshot, Transaction } from '../types/ledger';
import {
  formatDateTimeExact,
  formatFileTimestamp,
  formatNumber,
} from './formatters';

function triggerDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(parts[1]);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    arr[i] = binary.charCodeAt(i);
  }
  return new Blob([arr], { type: mime });
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function renderReportToPngDataUrl(element: HTMLElement): Promise<string> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors
    }
  }
  try {
    return await toPng(element, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: '#ffffff',
    });
  } catch {
    // Fallback if cross-origin font stylesheet blocks embedding in SVG foreignObject
    return await toPng(element, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: '#ffffff',
      skipFonts: true,
    });
  }
}

export async function exportReportAsPng(
  element: HTMLElement,
  filePrefix = 'صندوق_خمايسة'
): Promise<{
  filename: string;
  blob: Blob;
}> {
  const dataUrl = await renderReportToPngDataUrl(element);
  const filename = `${filePrefix}_${formatFileTimestamp()}.png`;
  triggerDownload(dataUrl, filename);
  return { filename, blob: dataUrlToBlob(dataUrl) };
}

export async function exportReportAsPdf(
  element: HTMLElement,
  filePrefix = 'صندوق_خمايسة'
): Promise<{
  filename: string;
  blob: Blob;
}> {
  const dataUrl = await renderReportToPngDataUrl(element);
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('تعذر تحميل صورة التقرير لإنشاء ملف PDF'));
    img.src = dataUrl;
  });

  const orientation = img.width >= img.height ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const usableWidth = pageWidth - margin * 2;
  const usableHeight = pageHeight - margin * 2;

  const imgRatio = img.height / img.width;
  const scaledHeight = usableWidth * imgRatio;

  if (scaledHeight <= usableHeight) {
    pdf.addImage(dataUrl, 'PNG', margin, margin, usableWidth, scaledHeight, undefined, 'FAST');
  } else {
    // Multi-page vertical slicing preserving crisp Arabic shaping
    const pxPerMm = img.width / usableWidth;
    const sliceHeightPx = Math.floor(usableHeight * pxPerMm);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    let offsetY = 0;
    let pageIdx = 0;

    while (offsetY < img.height) {
      const currentSlicePx = Math.min(sliceHeightPx, img.height - offsetY);
      canvas.width = img.width;
      canvas.height = currentSlicePx;
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(
          img,
          0,
          offsetY,
          img.width,
          currentSlicePx,
          0,
          0,
          img.width,
          currentSlicePx
        );
      }
      const sliceDataUrl = canvas.toDataURL('image/png');
      const sliceHeightMm = currentSlicePx / pxPerMm;
      if (pageIdx > 0) pdf.addPage();
      pdf.addImage(sliceDataUrl, 'PNG', margin, margin, usableWidth, sliceHeightMm, undefined, 'FAST');
      offsetY += currentSlicePx;
      pageIdx += 1;
    }
  }

  const filename = `${filePrefix}_${formatFileTimestamp()}.pdf`;
  const blob = pdf.output('blob');
  pdf.save(filename);
  return { filename, blob };
}

export function exportTransactionsCsv(transactions: Transaction[]): {
  filename: string;
  blob: Blob;
} {
  const headers = [
    'م',
    'النوع',
    'اسم المشترك / الجهة',
    'المبلغ (₪)',
    'الفئة',
    'نوع الدفعة',
    'نوع السلفة',
    'حالة السلفة',
    'المسدد من السلفة',
    'تاريخ الاستحقاق',
    'الكفيل / المرجع',
    'تفاصيل الأجهزة والقطع',
    'التاريخ',
    'وقت التسجيل باللحظة',
    'ملاحظات',
  ];

  const rows = transactions.map((tx, idx) => {
    const itemsText =
      tx.lineItems && tx.lineItems.length > 0
        ? tx.lineItems
            .map((li) => `${li.name} × ${li.quantity} (${formatNumber(li.subtotal)} ₪)`)
            .join(' | ')
        : '';

    const advanceStatusAr =
      tx.advanceStatus === 'settled'
        ? 'مسددة بالكامل'
        : tx.advanceStatus === 'partial'
        ? 'مسددة جزئياً'
        : tx.advanceStatus === 'open'
        ? 'مفتوحة'
        : '';

    return [
      idx + 1,
      tx.type === 'incoming' ? 'وارد' : 'صادر',
      tx.partyName,
      formatNumber(tx.amount),
      tx.entryCategory,
      tx.paymentType,
      tx.advanceType ?? '',
      advanceStatusAr,
      tx.advancePaidAmount !== undefined ? formatNumber(tx.advancePaidAmount) : '',
      tx.advanceDueDate ?? '',
      tx.advanceGuarantor ?? '',
      itemsText,
      tx.date,
      formatDateTimeExact(tx.timestamp),
      tx.notes ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const filename = `حركات_صندوق_خمايسة_${formatFileTimestamp()}.csv`;
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { filename, blob };
}

export function exportActivityLogCsv(logs: ActivityLogEntry[]): {
  filename: string;
  blob: Blob;
} {
  const headers = ['م', 'الوقت والتاريخ الدقيق', 'نوع العملية', 'التفاصيل', 'المبلغ (₪)'];

  const actionLabels: Record<ActivityLogEntry['action'], string> = {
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

  const rows = logs.map((entry, idx) =>
    [
      idx + 1,
      formatDateTimeExact(entry.timestamp),
      actionLabels[entry.action] ?? entry.action,
      entry.summary,
      entry.amount !== undefined ? formatNumber(entry.amount) : '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csvContent = `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const filename = `سجل_حركات_صندوق_خمايسة_${formatFileTimestamp()}.csv`;
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { filename, blob };
}

export function exportSnapshotJson(snapshot: LedgerSnapshot): {
  filename: string;
  blob: Blob;
} {
  const content = JSON.stringify(snapshot, null, 2);
  const blob = new Blob([content], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const filename = `نسخة_صندوق_خمايسة_${formatFileTimestamp(new Date(snapshot.updatedAt))}.json`;
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { filename, blob };
}

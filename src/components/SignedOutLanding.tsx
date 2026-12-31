import {
  Cloud,
  FileDown,
  HandCoins,
  ReceiptText,
  ShieldCheck,
} from 'lucide-react';
import { ShekelIcon } from './DomainIcons';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function SignedOutLanding({
  onSignIn,
  isSigningIn,
  notice,
}: SignedOutLandingProps) {
  return (
    <div className="min-h-screen bg-[#f1f7fb] text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-12">
        <div className="rounded-3xl border border-sky-200/80 bg-white p-8 shadow-[0_8px_32px_rgba(11,74,114,0.08)] sm:p-12">
          <div className="flex flex-col gap-8">
            <div>
              <div className="flex items-center gap-4">
                <img
                  src="/assets/aistudio/zain_logo_000d33ec.png"
                  alt="Zain Technology"
                  className="h-16 w-auto object-contain"
                />
                <div className="h-10 w-px bg-sky-200" />
                <div>
                  <span className="block text-2xl font-extrabold tracking-tight text-[#0b4a72]">
                    صندوق خمايسة
                  </span>
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                    <ReceiptText className="h-3.5 w-3.5 text-[#0284c7]" />
                    إدارة الوارد والصادر والسلف بالشيكل
                    <ShekelIcon className="h-3.5 w-3.5 text-[#0284c7]" />
                  </span>
                </div>
              </div>

              <h1 className="mt-7 text-3xl font-extrabold leading-snug text-[#0b4a72] sm:text-4xl">
                لوحة مالية واضحة لإدارة الصندوق والسلف
                <br />
                مع نسخ احتياطية تلقائية في Google Drive
              </h1>

              <p className="mt-4 max-w-2xl text-base font-medium leading-7 text-slate-600">
                سجّل دفعات المشتركين والفواتير والسلف وأسعار الأجهزة والقطع مع توقيت
                كل حركة باللحظة. عند ربط حسابك في Google Drive، تُحفظ نسخة احتياطية
                مع كل حركة مالية ويسترجع التطبيق آخر نسخة تلقائياً أينما فتحته.
              </p>
            </div>

            <div className="grid gap-5 border-y border-sky-100 py-6 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#0284c7]">
                  <Cloud className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-[#0b4a72]">
                    حفظ واسترجاع تلقائي
                  </h2>
                  <p className="mt-1 text-xs font-medium leading-5 text-slate-500">
                    مجلد خاص في Google Drive يحفظ نسخاً متسلسلة مع كل حركة مالية.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff1f2] text-[#e11d48]">
                  <HandCoins className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-[#0b4a72]">
                    سلف وحاسبة أسعار
                  </h2>
                  <p className="mt-1 text-xs font-medium leading-5 text-slate-500">
                    ريسيفر، راوتر، مقوي، أدابتر POE، قطع، وأنواع دفعات وسلف تفاعلية.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ecfdf5] text-[#059669]">
                  <FileDown className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-[#0b4a72]">
                    تصدير PDF و PNG فوري
                  </h2>
                  <p className="mt-1 text-xs font-medium leading-5 text-slate-500">
                    تقارير واضحة بخط Cairo وسجل حركات كامل بالطابع الزمني الدقيق.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span>
                    {isSigningIn ? 'جارٍ الاتصال بحساب Google...' : 'Sign in with Google'}
                  </span>
                </div>
              </button>

              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#0284c7]" />
                <span>
                  يصل التطبيق فقط للملفات التي ينشئها داخل مجلد النسخ الاحتياطية في
                  Google Drive.
                </span>
              </div>
            </div>

            {notice && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-900">
                {notice}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CloudCheck,
  HandCoins,
  History,
  Loader2,
  LogOut,
  Plus,
  ReceiptText,
  RefreshCw,
  Router,
} from 'lucide-react';
import { ActivityAndBackups } from './components/ActivityAndBackups';
import { AdvancesPanel } from './components/AdvancesPanel';
import { CatalogAndOptions } from './components/CatalogAndOptions';
import { ConfirmModal } from './components/ConfirmModal';
import { ExportReportTemplate } from './components/ExportReportTemplate';
import { KpiSummary } from './components/KpiSummary';
import { LedgerTable } from './components/LedgerTable';
import { QuickAddBar } from './components/QuickAddBar';
import { SignedOutLanding } from './components/SignedOutLanding';
import {
  TransactionModal,
  type TransactionDraft,
} from './components/TransactionModal';
import {
  DEFAULT_CATALOG,
  DEFAULT_OPTIONS,
  buildBaselineTransactions,
} from './data/initialLedger';
import {
  clearAccessToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/firebaseAuth';
import {
  DriveAuthError,
  deleteDriveFile,
  downloadDriveBackup,
  ensureBackupFolder,
  fetchLatestDriveBackup,
  listDriveBackups,
  uploadDriveBackup,
  uploadReportBlobToDrive,
} from './services/googleDrive';
import type {
  ActivityAction,
  ActivityLogEntry,
  CatalogItem,
  DriveBackupFile,
  EquipmentLineItem,
  LedgerSnapshot,
  OptionLists,
  Transaction,
  TransactionType,
} from './types/ledger';
import {
  exportActivityLogCsv,
  exportReportAsPdf,
  exportReportAsPng,
  exportSnapshotJson,
  exportTransactionsCsv,
} from './utils/exportReports';
import {
  computeSummary,
  formatCurrency,
  formatTimeOnly,
  generateId,
  getTodayDateStr,
} from './utils/formatters';

type ActiveTab = 'ledger' | 'advances' | 'catalog' | 'backups';

const LOCAL_CACHE_KEY = 'khamaiseh_cashbox_snapshot_v1';

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'danger' | 'primary';
  action: () => Promise<void> | void;
}

function readLocalCache(): LedgerSnapshot | null {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LedgerSnapshot;
    if (!parsed || !Array.isArray(parsed.transactions)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeLocalCache(snapshot: LedgerSnapshot) {
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  // Auth state (gated strictly behind Google Sign-In)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<ActiveTab>('ledger');
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error' | 'info';
  } | null>(null);

  // Live Ledger State
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>(DEFAULT_CATALOG);
  const [options, setOptions] = useState<OptionLists>(DEFAULT_OPTIONS);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);

  // Google Drive backup state
  const [driveFolderId, setDriveFolderId] = useState<string | null>(null);
  const [backups, setBackups] = useState<DriveBackupFile[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(null);
  const [lastBackupName, setLastBackupName] = useState<string | null>(null);

  // Modals state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txInitialType, setTxInitialType] = useState<TransactionType>('incoming');
  const [txInitialAmount, setTxInitialAmount] = useState<number | undefined>();
  const [txInitialLineItems, setTxInitialLineItems] = useState<
    EquipmentLineItem[] | undefined
  >();
  const [txInitialCategory, setTxInitialCategory] = useState<string | undefined>();

  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [reportGeneratedAt, setReportGeneratedAt] = useState<string>(
    new Date().toISOString()
  );
  const exportRef = useRef<HTMLDivElement | null>(null);
  const activityExportRef = useRef<HTMLDivElement | null>(null);
  const priceBackupTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (priceBackupTimerRef.current) {
        window.clearTimeout(priceBackupTimerRef.current);
      }
    };
  }, []);

  const summary = useMemo(() => computeSummary(transactions), [transactions]);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'info') => {
      setToast({ message, tone });
      window.setTimeout(() => {
        setToast((curr) => (curr?.message === message ? null : curr));
      }, 4200);
    },
    []
  );

  const applySnapshot = useCallback((snapshot: LedgerSnapshot) => {
    const cleanedTransactions = (snapshot.transactions ?? []).map((tx) =>
      tx.notes === 'مستورد من كشف صندوق خمايسة 2026'
        ? { ...tx, notes: undefined }
        : tx
    );
    setTransactions(cleanedTransactions);
    setCatalog(
      snapshot.catalog && snapshot.catalog.length > 0
        ? snapshot.catalog
        : DEFAULT_CATALOG
    );
    setOptions({
      paymentTypes:
        snapshot.options?.paymentTypes?.length > 0
          ? snapshot.options.paymentTypes
          : DEFAULT_OPTIONS.paymentTypes,
      advanceTypes:
        snapshot.options?.advanceTypes?.length > 0
          ? snapshot.options.advanceTypes
          : DEFAULT_OPTIONS.advanceTypes,
      incomingCategories:
        snapshot.options?.incomingCategories?.length > 0
          ? snapshot.options.incomingCategories
          : DEFAULT_OPTIONS.incomingCategories,
      outgoingCategories:
        snapshot.options?.outgoingCategories?.length > 0
          ? snapshot.options.outgoingCategories
          : DEFAULT_OPTIONS.outgoingCategories,
    });
    setActivityLog(snapshot.activityLog ?? []);
    setLastBackupTime(snapshot.updatedAt ?? null);
    writeLocalCache(snapshot);
  }, []);

  const buildSnapshot = useCallback(
    (
      nextTx: Transaction[],
      nextCatalog: CatalogItem[],
      nextOptions: OptionLists,
      nextLog: ActivityLogEntry[],
      reason: string
    ): LedgerSnapshot => {
      const updatedAt = new Date().toISOString();
      return {
        schemaVersion: 1,
        appName: 'صندوق خمايسة',
        updatedAt,
        backupReason: reason,
        transactions: nextTx,
        catalog: nextCatalog,
        options: nextOptions,
        activityLog: nextLog,
        summary: computeSummary(nextTx),
      };
    },
    []
  );

  const syncSnapshotToDrive = useCallback(
    async (snapshot: LedgerSnapshot, silent = false) => {
      const token = await getAccessToken();
      if (!token) {
        setSyncError('انتهت جلسة Google Drive. يرجى إعادة تسجيل الدخول للمزامنة.');
        return;
      }
      setIsSyncing(true);
      setSyncError(null);
      try {
        const folderId = driveFolderId ?? (await ensureBackupFolder(token));
        if (!driveFolderId) setDriveFolderId(folderId);
        const uploaded = await uploadDriveBackup(token, folderId, snapshot);
        setLastBackupTime(snapshot.updatedAt);
        setLastBackupName(uploaded.name);
        setBackups((prev) => [uploaded, ...prev]);
        if (!silent) {
          showToast('تم حفظ نسخة احتياطية على Google Drive بنجاح', 'success');
        }
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearAccessToken();
          setNeedsAuth(true);
          setAuthNotice(err.message);
          return;
        }
        const msg =
          err instanceof Error
            ? err.message
            : 'تعذر رفع النسخة الاحتياطية على Google Drive';
        setSyncError(msg);
        showToast('تعذرت المزامنة مع Drive (تم الحفظ محلياً)', 'error');
      } finally {
        setIsSyncing(false);
      }
    },
    [driveFolderId, showToast]
  );

  const commitState = useCallback(
    (
      nextTx: Transaction[],
      nextCatalog: CatalogItem[],
      nextOptions: OptionLists,
      action: ActivityAction,
      logSummary: string,
      opts?: {
        amount?: number;
        transactionType?: TransactionType;
        silentToast?: boolean;
      }
    ) => {
      const entry: ActivityLogEntry = {
        id: generateId('log'),
        timestamp: new Date().toISOString(),
        action,
        summary: logSummary,
        amount: opts?.amount,
        transactionType: opts?.transactionType,
      };
      const nextLog = [entry, ...activityLog].slice(0, 500);
      setTransactions(nextTx);
      setCatalog(nextCatalog);
      setOptions(nextOptions);
      setActivityLog(nextLog);

      const snapshot = buildSnapshot(
        nextTx,
        nextCatalog,
        nextOptions,
        nextLog,
        logSummary
      );
      writeLocalCache(snapshot);
      void syncSnapshotToDrive(snapshot, opts?.silentToast ?? true);
    },
    [activityLog, buildSnapshot, syncSnapshotToDrive]
  );

  const loadLatestFromDrive = useCallback(
    async (accessToken: string) => {
      setIsLoadingDrive(true);
      setSyncError(null);
      try {
        const result = await fetchLatestDriveBackup(accessToken);
        setDriveFolderId(result.folderId);
        setBackups(result.backups);
        if (result.latestSnapshot) {
          const latestFile = result.backups[0];
          const local = readLocalCache();
          const driveTime = new Date(result.latestSnapshot.updatedAt).getTime();
          const localTime = local ? new Date(local.updatedAt).getTime() : 0;

          if (local && local.transactions.length > 0 && localTime > driveTime + 2000) {
            applySnapshot(local);
            setLastBackupName(latestFile?.name ?? null);
            setSyncError(
              'لديك تعديلات محلية أحدث من نسخة Drive — اضغط "إعادة المحاولة" لرفعها ومزامنتها.'
            );
          } else {
            applySnapshot(result.latestSnapshot);
            setLastBackupName(latestFile?.name ?? null);
            showToast(
              `تم استرجاع آخر نسخة احتياطية تلقائياً (${latestFile?.name ?? 'Google Drive'})`,
              'success'
            );
          }
        } else {
          const local = readLocalCache();
          if (local && local.transactions.length > 0) {
            applySnapshot(local);
            showToast('تم تحميل البيانات المحلية — اضغط حفظ نسخة لرفعها إلى Drive', 'info');
          } else {
            const baseline = buildBaselineTransactions();
            const initialSnap = buildSnapshot(
              baseline,
              DEFAULT_CATALOG,
              DEFAULT_OPTIONS,
              [],
              'اعتماد كشف صندوق خمايسة الأساسي'
            );
            applySnapshot(initialSnap);
            void syncSnapshotToDrive(initialSnap, true);
          }
        }
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearAccessToken();
          setNeedsAuth(true);
          setAuthNotice(err.message);
          return;
        }
        setSyncError(
          err instanceof Error
            ? err.message
            : 'تعذر قراءة النسخ الاحتياطية من Google Drive.'
        );
      } finally {
        setIsLoadingDrive(false);
      }
    },
    [applySnapshot, showToast]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void loadLatestFromDrive(accessToken);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [loadLatestFromDrive]);

  // Auto-check Google Drive for a newer backup whenever the user returns to this tab
  useEffect(() => {
    if (needsAuth) return;
    const handleVisibility = async () => {
      if (document.visibilityState !== 'visible') return;
      if (isSyncing || isLoadingDrive) return;
      const token = await getAccessToken();
      if (!token) return;
      try {
        const folderId = driveFolderId ?? (await ensureBackupFolder(token));
        const list = await listDriveBackups(token, folderId);
        if (list.length === 0) return;
        setBackups(list);
        const newest = list[0];
        if (lastBackupName && newest.name === lastBackupName) return;
        const newestTime = new Date(newest.createdTime).getTime();
        const currentTime = lastBackupTime ? new Date(lastBackupTime).getTime() : 0;
        if (newestTime > currentTime + 5000) {
          const snap = await downloadDriveBackup(token, newest.id);
          applySnapshot(snap);
          setLastBackupName(newest.name);
          showToast('تم تحديث البيانات بأحدث نسخة احتياطية من Google Drive', 'info');
        }
      } catch {
        // Silent background check; explicit errors surface on manual sync/mutation
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [
    needsAuth,
    isSyncing,
    isLoadingDrive,
    driveFolderId,
    lastBackupName,
    lastBackupTime,
    applySnapshot,
    showToast,
  ]);

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
        await loadLatestFromDrive(result.accessToken);
      }
    } catch {
      setAuthNotice(
        'تم إلغاء تسجيل الدخول أو حظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setDriveFolderId(null);
    setBackups([]);
    setTransactions([]);
    setActivityLog([]);
    setLastBackupTime(null);
  };

  // --- Transaction CRUD ---
  const openNewTransaction = (
    type: TransactionType,
    preset?: {
      amount?: number;
      lineItems?: EquipmentLineItem[];
      category?: string;
    }
  ) => {
    setEditingTx(null);
    setTxInitialType(type);
    setTxInitialAmount(preset?.amount);
    setTxInitialLineItems(preset?.lineItems);
    setTxInitialCategory(preset?.category);
    setTxModalOpen(true);
  };

  const handleSaveTransaction = (draft: TransactionDraft, editingId?: string) => {
    if (editingId) {
      const nextTx = transactions.map((t) =>
        t.id === editingId
          ? {
              ...t,
              ...draft,
            }
          : t
      );
      commitState(
        nextTx,
        catalog,
        options,
        'edit',
        `تعديل حركة ${draft.type === 'incoming' ? 'وارد' : 'صادر'}: ${draft.partyName}`,
        { amount: draft.amount, transactionType: draft.type }
      );
      showToast('تم حفظ التعديل وتحديث النسخة الاحتياطية', 'success');
    } else {
      const newTx: Transaction = {
        id: generateId(draft.type === 'incoming' ? 'in' : 'out'),
        timestamp: new Date().toISOString(),
        ...draft,
      };
      const nextTx = [newTx, ...transactions];
      commitState(
        nextTx,
        catalog,
        options,
        'add',
        `إضافة ${draft.type === 'incoming' ? 'وارد' : 'صادر'}: ${draft.partyName} (${draft.paymentType}${
          draft.advanceType ? ` · ${draft.advanceType}` : ''
        })`,
        { amount: draft.amount, transactionType: draft.type }
      );
      showToast('تمت إضافة الحركة وحفظ نسخة احتياطية على Drive', 'success');
    }
  };

  const handleDeleteTransaction = (tx: Transaction) => {
    setConfirmState({
      title: 'حذف الحركة المالية؟',
      description: `سيتم حذف "${tx.partyName}" بمبلغ ${formatCurrency(
        tx.amount
      )} من السجل وحفظ نسخة احتياطية جديدة تعكس التحديث.`,
      confirmLabel: 'حذف نهائياً',
      tone: 'danger',
      action: () => {
        const nextTx = transactions.filter((t) => t.id !== tx.id);
        commitState(
          nextTx,
          catalog,
          options,
          'delete',
          `حذف حركة ${tx.type === 'incoming' ? 'وارد' : 'صادر'}: ${tx.partyName}`,
          { amount: tx.amount, transactionType: tx.type }
        );
        showToast('تم حذف الحركة وحفظ نسخة احتياطية محدثة', 'info');
      },
    });
  };

  const handleRepayAdvance = (
    adv: Transaction,
    repayAmount: number,
    paymentType: string
  ) => {
    const currentPaid = Math.min(
      adv.amount,
      Math.max(0, adv.advancePaidAmount ?? 0)
    );
    const updatedPaid = Math.min(adv.amount, currentPaid + repayAmount);
    const isSettled = updatedPaid >= adv.amount;

    const updatedTxList = transactions.map((t) =>
      t.id === adv.id
        ? {
            ...t,
            advancePaidAmount: updatedPaid,
            advanceStatus: isSettled ? ('settled' as const) : ('partial' as const),
          }
        : t
    );

    const repaymentIncoming: Transaction = {
      id: generateId('repay'),
      type: 'incoming',
      partyName: `تسديد سلفة: ${adv.partyName}`,
      amount: repayAmount,
      date: getTodayDateStr(),
      timestamp: new Date().toISOString(),
      entryCategory: 'تسديد سلفة',
      paymentType,
      notes: isSettled
        ? 'تم تسديد السلفة بالكامل'
        : `دفعة جزئية — المتبقي ${formatCurrency(adv.amount - updatedPaid)}`,
    };

    const nextTx = [repaymentIncoming, ...updatedTxList];
    commitState(
      nextTx,
      catalog,
      options,
      'settle',
      `تسديد سلفة "${adv.partyName}" (${paymentType})`,
      { amount: repayAmount, transactionType: 'incoming' }
    );
    showToast('تم تسجيل التسديد وإضافته للوارد مع نسخة احتياطية', 'success');
  };

  const handleToggleReviewed = (tx: Transaction) => {
    const nextReviewed = !tx.reviewed;
    const nextTx = transactions.map((t) =>
      t.id === tx.id ? { ...t, reviewed: nextReviewed } : t
    );
    commitState(
      nextTx,
      catalog,
      options,
      'edit',
      `${nextReviewed ? 'اعتماد مراجعة' : 'إلغاء مراجعة'} الحركة: ${tx.partyName}`,
      { amount: tx.amount, transactionType: tx.type, silentToast: true }
    );
  };

  // --- Catalog & Option Lists ---
  const handleUpdatePrice = (id: string, price: number) => {
    const nextCatalog = catalog.map((item) =>
      item.id === id
        ? { ...item, price, updatedAt: new Date().toISOString() }
        : item
    );
    const changed = catalog.find((c) => c.id === id);
    setCatalog(nextCatalog);

    const snapshot = buildSnapshot(
      transactions,
      nextCatalog,
      options,
      activityLog,
      `تحديث سعر ${changed?.name ?? ''}`
    );
    writeLocalCache(snapshot);

    if (priceBackupTimerRef.current) {
      window.clearTimeout(priceBackupTimerRef.current);
    }
    priceBackupTimerRef.current = window.setTimeout(() => {
      void syncSnapshotToDrive(snapshot, true);
    }, 1500);
  };

  const handleAddCatalogItem = (
    name: string,
    price: number,
    unit: string
  ): CatalogItem => {
    const created: CatalogItem = {
      id: generateId('cat'),
      name,
      price,
      category: 'custom',
      unit,
      updatedAt: new Date().toISOString(),
    };
    const nextCatalog = [...catalog, created];
    commitState(
      transactions,
      nextCatalog,
      options,
      'price_update',
      `إضافة بند تسعير جديد: ${name}`,
      { amount: price }
    );
    showToast(`تمت إضافة "${name}" لقائمة الأسعار`, 'success');
    return created;
  };

  const handleDeleteCatalogItem = (item: CatalogItem) => {
    setConfirmState({
      title: 'حذف بند التسعير؟',
      description: `هل تريد إزالة "${item.name}" من قائمة الأسعار والحاسبة؟ لن تتأثر الحركات السابقة المسجلة.`,
      confirmLabel: 'حذف البند',
      tone: 'danger',
      action: () => {
        const nextCatalog = catalog.filter((c) => c.id !== item.id);
        commitState(
          transactions,
          nextCatalog,
          options,
          'price_update',
          `حذف بند تسعير: ${item.name}`
        );
      },
    });
  };

  const handleAddOption = (kind: keyof OptionLists, value: string) => {
    const trimmed = value.trim();
    if (!trimmed || options[kind].includes(trimmed)) return;
    const nextOptions: OptionLists = {
      ...options,
      [kind]: [...options[kind], trimmed],
    };
    commitState(
      transactions,
      catalog,
      nextOptions,
      'option_update',
      `إضافة خيار جديد: ${trimmed}`
    );
  };

  const handleRemoveOption = (kind: keyof OptionLists, value: string) => {
    const nextOptions: OptionLists = {
      ...options,
      [kind]: options[kind].filter((v) => v !== value),
    };
    commitState(
      transactions,
      catalog,
      nextOptions,
      'option_update',
      `حذف خيار: ${value}`
    );
  };

  // --- Baseline Import ---
  const handleImportBaseline = () => {
    setConfirmState({
      title: 'استيراد كشف صندوق خمايسة 2026 الأساسي؟',
      description:
        'سيتم استيراد 18 حركة وارد (1,198 ₪) وحركة صادر واحدة (سلف خمايسة وقت المستشفى — 1,066 ₪) برصيد متبقٍ 132 ₪ وحفظ نسخة احتياطية على Google Drive.',
      confirmLabel: 'استيراد وحفظ',
      tone: 'primary',
      action: () => {
        const baseline = buildBaselineTransactions();
        const nextTx = [...baseline, ...transactions];
        commitState(
          nextTx,
          catalog,
          options,
          'import',
          'استيراد كشف صندوق خمايسة 2026 (18 وارد · 1 صادر)',
          { amount: 132 }
        );
        showToast('تم استيراد الكشف الأساسي وحفظ نسخة احتياطية على Drive', 'success');
      },
    });
  };

  // --- Drive Backup Actions ---
  const handleManualBackup = async () => {
    const snapshot = buildSnapshot(
      transactions,
      catalog,
      options,
      activityLog,
      'نسخة احتياطية يدوية'
    );
    writeLocalCache(snapshot);
    await syncSnapshotToDrive(snapshot, false);
  };

  const handleRefreshBackups = async () => {
    const token = await getAccessToken();
    if (!token) return;
    setIsSyncing(true);
    try {
      const folderId = driveFolderId ?? (await ensureBackupFolder(token));
      setDriveFolderId(folderId);
      const list = await listDriveBackups(token, folderId);
      setBackups(list);
      showToast('تم تحديث قائمة النسخ الاحتياطية', 'info');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearAccessToken();
        setNeedsAuth(true);
        setAuthNotice(err.message);
        return;
      }
      showToast('تعذر تحديث قائمة النسخ الاحتياطية', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRestoreBackup = (file: DriveBackupFile) => {
    setConfirmState({
      title: 'استعادة هذه النسخة الاحتياطية؟',
      description: `سيتم استبدال البيانات الحالية في الشاشة بمحتوى الملف "${file.name}".`,
      confirmLabel: 'استعادة النسخة',
      tone: 'primary',
      action: async () => {
        const token = await getAccessToken();
        if (!token) return;
        const snapshot = await downloadDriveBackup(token, file.id);
        applySnapshot(snapshot);
        setLastBackupName(file.name);
        showToast(`تمت استعادة النسخة "${file.name}" بنجاح`, 'success');
      },
    });
  };

  const handleDeleteBackup = (file: DriveBackupFile) => {
    setConfirmState({
      title: 'حذف النسخة الاحتياطية من Google Drive؟',
      description: `سيتم حذف الملف "${file.name}" من مجلد النسخ الاحتياطية في حسابك على Google Drive. لا يمكن التراجع عن هذا الإجراء.`,
      confirmLabel: 'حذف من Drive',
      tone: 'danger',
      action: async () => {
        const token = await getAccessToken();
        if (!token) return;
        await deleteDriveFile(token, file.id);
        setBackups((prev) => prev.filter((b) => b.id !== file.id));
        showToast('تم حذف النسخة الاحتياطية من Google Drive', 'info');
      },
    });
  };

  // --- Exports ---
  const logExportEvent = (summaryText: string) => {
    const entry: ActivityLogEntry = {
      id: generateId('exp'),
      timestamp: new Date().toISOString(),
      action: 'export',
      summary: summaryText,
    };
    setActivityLog((prev) => [entry, ...prev].slice(0, 500));
  };

  const handleExportPdf = async () => {
    if (!exportRef.current) return;
    setReportGeneratedAt(new Date().toISOString());
    setIsExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 80));
      await exportReportAsPdf(exportRef.current);
      logExportEvent('تصدير تقرير PDF لصندوق خمايسة');
      showToast('تم تصدير تقرير PDF بنجاح', 'success');
    } catch {
      showToast('تعذر إنشاء ملف PDF، يمكنك تجربة زر الطباعة', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPng = async () => {
    if (!exportRef.current) return;
    setReportGeneratedAt(new Date().toISOString());
    setIsExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 80));
      await exportReportAsPng(exportRef.current);
      logExportEvent('تصدير صورة PNG لصندوق خمايسة');
      showToast('تم تصدير صورة PNG بنجاح', 'success');
    } catch {
      showToast('تعذر تصدير الصورة PNG', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportActivityPdf = async () => {
    if (!activityExportRef.current) return;
    setReportGeneratedAt(new Date().toISOString());
    setIsExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 80));
      await exportReportAsPdf(activityExportRef.current, 'سجل_حركات_صندوق_خمايسة');
      logExportEvent('تصدير سجل الحركات باللحظة (PDF)');
      showToast('تم تصدير سجل الحركات كملف PDF بنجاح', 'success');
    } catch {
      showToast('تعذر تصدير سجل الحركات PDF', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportActivityPng = async () => {
    if (!activityExportRef.current) return;
    setReportGeneratedAt(new Date().toISOString());
    setIsExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 80));
      await exportReportAsPng(activityExportRef.current, 'سجل_حركات_صندوق_خمايسة');
      logExportEvent('تصدير سجل الحركات باللحظة (PNG)');
      showToast('تم تصدير سجل الحركات كصورة PNG بنجاح', 'success');
    } catch {
      showToast('تعذر تصدير سجل الحركات PNG', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleUploadPdfToDrive = async () => {
    if (!exportRef.current) return;
    const token = await getAccessToken();
    if (!token) return;
    setReportGeneratedAt(new Date().toISOString());
    setIsExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 80));
      const { filename, blob } = await exportReportAsPdf(exportRef.current);
      const folderId = driveFolderId ?? (await ensureBackupFolder(token));
      setDriveFolderId(folderId);
      await uploadReportBlobToDrive(token, folderId, filename, 'application/pdf', blob);
      logExportEvent(`تصدير وحفظ تقرير PDF على Google Drive (${filename})`);
      showToast('تم تنزيل تقرير PDF وحفظ نسخة منه في Google Drive', 'success');
    } catch {
      showToast('تعذر حفظ التقرير في Google Drive', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportTxCsv = () => {
    exportTransactionsCsv(transactions);
    logExportEvent('تصدير جدول الحركات CSV');
    showToast('تم تصدير جدول الحركات (CSV)', 'success');
  };

  const handleExportActCsv = () => {
    exportActivityLogCsv(activityLog);
    logExportEvent('تصدير سجل العمليات باللحظة CSV');
    showToast('تم تصدير سجل العمليات (CSV)', 'success');
  };

  const handleExportJson = () => {
    const snap = buildSnapshot(
      transactions,
      catalog,
      options,
      activityLog,
      'تصدير يدوي JSON'
    );
    exportSnapshotJson(snap);
    logExportEvent('تصدير نسخة احتياطية JSON');
  };

  // --- Auth Gate Render ---
  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-teal-700" />
          <span>جارٍ التحقق من حساب Google Drive...</span>
        </div>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <SignedOutLanding
        onSignIn={handleSignIn}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: typeof ReceiptText;
  }> = [
    { id: 'ledger', label: 'الوارد والصادر', icon: ReceiptText },
    { id: 'advances', label: 'السلف', icon: HandCoins },
    { id: 'catalog', label: 'الأسعار والحاسبة', icon: Router },
    { id: 'backups', label: 'السجل والنسخ', icon: History },
  ];

  return (
    <div className="min-h-screen bg-[#f1f7fb] text-slate-900">
      {/* 3-Zone Single-Line Top Bar — Zain Blue Identity */}
      <header className="no-print sticky top-0 z-30 border-b border-sky-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Zone 1: Zain Logo + Brand Wordmark */}
          <div className="flex shrink-0 items-center gap-3 whitespace-nowrap">
            <img
              src="/assets/aistudio/zain_logo_000d33ec.png"
              alt="Zain Technology"
              className="h-10 w-auto object-contain"
            />
            <div className="h-6 w-px bg-sky-200" />
            <span className="text-lg font-extrabold tracking-tight text-[#0b4a72]">
              صندوق خمايسة
            </span>
          </div>

          {/* Zone 2: Concise RTL Nav Tabs */}
          <nav
            aria-label="أقسام التطبيق"
            className="hidden items-center gap-1 md:flex"
          >
            {navItems.map((tab) => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-bold transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[#0b4a72] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-sky-50 hover:text-[#0b4a72]'
                  }`}
                >
                  <TabIcon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action + Sign Out */}
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            <button
              type="button"
              onClick={() => openNewTransaction('incoming')}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-l from-[#0284c7] to-[#28a9e0] px-4 py-2 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              <span>حركة جديدة</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-white p-2 text-slate-500 hover:bg-sky-50 hover:text-[#0b4a72]"
              title={`تسجيل الخروج (${user?.email ?? ''})`}
              aria-label="تسجيل الخروج"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Nav Tabs */}
        <div className="flex gap-1 overflow-x-auto border-t border-sky-100 px-4 py-2 md:hidden">
          {navItems.map((tab) => {
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold ${
                  activeTab === tab.id
                    ? 'bg-[#0b4a72] text-white'
                    : 'text-slate-600 hover:bg-sky-50'
                }`}
              >
                <TabIcon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="no-print mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6">
        {/* Contextual Backup Sync Line (subtle, unboxed) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            {isLoadingDrive || isSyncing ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-teal-700" />
                <span>
                  {isLoadingDrive
                    ? 'جارٍ استرجاع أحدث نسخة احتياطية من Google Drive...'
                    : 'جارٍ حفظ نسخة احتياطية على Google Drive...'}
                </span>
              </>
            ) : syncError ? (
              <>
                <AlertCircle className="h-3.5 w-3.5 text-rose-700" />
                <span className="text-rose-800">{syncError}</span>
                <button
                  type="button"
                  onClick={handleManualBackup}
                  className="font-semibold text-teal-700 underline"
                >
                  إعادة المحاولة
                </button>
              </>
            ) : (
              <>
                <CloudCheck className="h-3.5 w-3.5 text-teal-700" />
                <span>
                  متصل بـ Google Drive ({user?.email})
                  {lastBackupTime
                    ? ` · آخر نسخة احتياطية: ${formatTimeOnly(lastBackupTime)}`
                    : ''}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExporting}
              className="font-medium text-slate-700 hover:text-teal-700 disabled:opacity-50"
            >
              تصدير PDF
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={handleExportPng}
              disabled={isExporting}
              className="font-medium text-slate-700 hover:text-teal-700 disabled:opacity-50"
            >
              تصدير PNG
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={handleExportTxCsv}
              className="font-medium text-slate-700 hover:text-teal-700"
            >
              تصدير الحركات
            </button>
          </div>
        </div>

        {/* Always-Visible Fast Calculation KPI Bar */}
        <KpiSummary summary={summary} />

        {/* Inline Quick Add Bar (visible at top on Ledger & Advances tabs) */}
        {(activeTab === 'ledger' || activeTab === 'advances') &&
          !isLoadingDrive && (
            <QuickAddBar
              options={options}
              defaultMode="advance"
              onQuickAdd={(draft) => handleSaveTransaction(draft)}
              onOpenFullModal={(type, category) =>
                openNewTransaction(type, { category })
              }
            />
          )}

        {/* Real Empty State on fresh Drive folder */}
        {!isLoadingDrive &&
        transactions.length === 0 &&
        activeTab === 'ledger' ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              صندوق خمايسة جاهز للبدء
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
              لم يتم العثور على نسخة احتياطية سابقة في مجلد Google Drive. يمكنك
              البدء بتسجيل أول حركة مالية أو استيراد بيانات الكشف المرفق (18 حركة
              وارد بقيمة 1,198 ₪ وحركة صادر واحدة بقيمة 1,066 ₪).
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openNewTransaction('incoming')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                <Plus className="h-4 w-4" />
                تسجيل أول حركة
              </button>
              <button
                type="button"
                onClick={handleImportBaseline}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                استيراد كشف صندوق خمايسة 2026
              </button>
            </div>
          </div>
        ) : (
          <>
            {isLoadingDrive ? (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
                <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
                <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
              </div>
            ) : (
              <>
                {activeTab === 'ledger' && (
                  <LedgerTable
                    transactions={transactions}
                    options={options}
                    onAddTransaction={(type) => openNewTransaction(type)}
                    onEdit={(tx) => {
                      setEditingTx(tx);
                      setTxModalOpen(true);
                    }}
                    onDelete={handleDeleteTransaction}
                    onToggleReviewed={handleToggleReviewed}
                  />
                )}

                {activeTab === 'advances' && (
                  <AdvancesPanel
                    transactions={transactions}
                    options={options}
                    onAddAdvance={() =>
                      openNewTransaction('outgoing', { category: 'سلفة صادرة' })
                    }
                    onEdit={(tx) => {
                      setEditingTx(tx);
                      setTxModalOpen(true);
                    }}
                    onDelete={handleDeleteTransaction}
                    onRepayAdvance={handleRepayAdvance}
                  />
                )}

                {activeTab === 'catalog' && (
                  <CatalogAndOptions
                    catalog={catalog}
                    options={options}
                    currentBalance={summary.balance}
                    onUpdatePrice={handleUpdatePrice}
                    onAddCatalogItem={handleAddCatalogItem}
                    onDeleteCatalogItem={handleDeleteCatalogItem}
                    onAddOption={handleAddOption}
                    onRemoveOption={handleRemoveOption}
                    onSendCalcToTransaction={(type, amount, lineItems, category) =>
                      openNewTransaction(type, { amount, lineItems, category })
                    }
                  />
                )}

                {activeTab === 'backups' && (
                  <ActivityAndBackups
                    activityLog={activityLog}
                    backups={backups}
                    hasTransactions={transactions.length > 0}
                    isSyncing={isSyncing}
                    isExporting={isExporting}
                    lastBackupTime={lastBackupTime}
                    lastBackupName={lastBackupName}
                    onManualBackup={handleManualBackup}
                    onRefreshBackups={handleRefreshBackups}
                    onRestoreBackup={handleRestoreBackup}
                    onDeleteBackup={handleDeleteBackup}
                    onExportPdf={handleExportPdf}
                    onExportPng={handleExportPng}
                    onExportActivityPdf={handleExportActivityPdf}
                    onExportActivityPng={handleExportActivityPng}
                    onExportTransactionsCsv={handleExportTxCsv}
                    onExportActivityCsv={handleExportActCsv}
                    onExportJson={handleExportJson}
                    onPrintReport={() => window.print()}
                    onImportBaseline={handleImportBaseline}
                    onUploadPdfToDrive={handleUploadPdfToDrive}
                  />
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Off-screen report renderers for faithful Arabic PDF / PNG export */}
      <div
        className="pointer-events-none fixed -left-[9999px] top-0 print:static print:left-0 print:block"
        aria-hidden="true"
      >
        <ExportReportTemplate
          ref={exportRef}
          mode="full"
          transactions={transactions}
          activityLog={activityLog}
          summary={summary}
          generatedAt={reportGeneratedAt}
        />
      </div>
      <div
        className="pointer-events-none fixed -left-[9999px] top-0"
        aria-hidden="true"
      >
        <ExportReportTemplate
          ref={activityExportRef}
          mode="activity_log"
          transactions={transactions}
          activityLog={activityLog}
          summary={summary}
          generatedAt={reportGeneratedAt}
        />
      </div>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={txModalOpen}
        editingTransaction={editingTx}
        initialType={txInitialType}
        initialAmount={txInitialAmount}
        initialLineItems={txInitialLineItems}
        initialCategory={txInitialCategory}
        currentBalance={summary.balance}
        catalog={catalog}
        options={options}
        onAddOption={handleAddOption}
        onAddCatalogItem={handleAddCatalogItem}
        onSave={handleSaveTransaction}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
      />

      {/* Explicit Confirmation Modal (no window.confirm) */}
      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        tone={confirmState?.tone}
        busy={confirmBusy}
        onCancel={() => {
          if (!confirmBusy) setConfirmState(null);
        }}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmBusy(true);
          try {
            await confirmState.action();
          } finally {
            setConfirmBusy(false);
            setConfirmState(null);
          }
        }}
      />

      {/* Non-intrusive Toast Feedback */}
      {toast && (
        <div
          className={`no-print fixed bottom-5 left-5 z-50 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.tone === 'success'
              ? 'border-teal-200 bg-teal-900 text-white'
              : toast.tone === 'error'
              ? 'border-rose-200 bg-rose-900 text-white'
              : 'border-slate-200 bg-slate-900 text-white'
          }`}
          role="status"
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

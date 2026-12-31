export type TransactionType = 'incoming' | 'outgoing';

export type AdvanceStatus = 'open' | 'partial' | 'settled';

export interface EquipmentLineItem {
  itemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  partyName: string;
  amount: number;
  date: string;
  timestamp: string;
  entryCategory: string;
  paymentType: string;
  advanceType?: string;
  advanceDueDate?: string;
  advancePaidAmount?: number;
  advanceStatus?: AdvanceStatus;
  advanceGuarantor?: string;
  lineItems?: EquipmentLineItem[];
  notes?: string;
  reviewed?: boolean;
}

export interface CatalogItem {
  id: string;
  name: string;
  price: number;
  category: 'equipment' | 'parts' | 'custom';
  unit: string;
  updatedAt: string;
}

export interface OptionLists {
  paymentTypes: string[];
  advanceTypes: string[];
  incomingCategories: string[];
  outgoingCategories: string[];
}

export type ActivityAction =
  | 'add'
  | 'edit'
  | 'delete'
  | 'import'
  | 'backup'
  | 'restore'
  | 'price_update'
  | 'option_update'
  | 'export'
  | 'settle';

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  action: ActivityAction;
  summary: string;
  amount?: number;
  transactionType?: TransactionType;
}

export interface LedgerSummary {
  totalIn: number;
  totalOut: number;
  balance: number;
  incomingCount: number;
  outgoingCount: number;
  openAdvancesTotal: number;
  openAdvancesCount: number;
  settledAdvancesTotal: number;
  equipmentSalesTotal: number;
}

export interface LedgerSnapshot {
  schemaVersion: number;
  appName: string;
  updatedAt: string;
  backupReason: string;
  transactions: Transaction[];
  catalog: CatalogItem[];
  options: OptionLists;
  activityLog: ActivityLogEntry[];
  summary: LedgerSummary;
}

export interface DriveBackupFile {
  id: string;
  name: string;
  createdTime: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

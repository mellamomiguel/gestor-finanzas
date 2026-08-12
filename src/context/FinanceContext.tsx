import { PropsWithChildren, ReactElement, createContext, useContext, useEffect, useState } from 'react';
import { Appearance } from 'react-native';

import { getDatabase } from '@/src/data/database';
import { createRepositories, FinanceRepositories } from '@/src/data/repositories';
import { calculateAccountBalance } from '@/src/domain/finance';
import { nextRecurringDate } from '@/src/domain/recurring';
import {
  Account,
  AccountDraft,
  BackupPayload,
  Category,
  CategoryDraft,
  RecurringDraft,
  RecurringRule,
  Transaction,
  TransactionDraft,
} from '@/src/types/finance';

interface FinanceContextValue {
  isLoading: boolean;
  error: string | null;
  hasCompletedOnboarding: boolean;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  settings: Record<string, string | null>;
  refresh: () => void;
  completeOnboarding: (mainAccount: AccountDraft, savingsAccount?: AccountDraft) => void;
  addAccount: (draft: AccountDraft) => void;
  updateAccount: (id: string, draft: Pick<AccountDraft, 'name' | 'type'>) => void;
  archiveAccount: (id: string) => void;
  restoreAccount: (id: string) => void;
  addCategory: (draft: CategoryDraft) => void;
  updateCategory: (id: string, name: string) => void;
  archiveCategory: (id: string) => void;
  restoreCategory: (id: string) => void;
  addTransaction: (draft: TransactionDraft) => void;
  addTransactionWithRecurring: (transactionDraft: TransactionDraft, recurringDraft: RecurringDraft) => void;
  updateTransaction: (id: string, draft: TransactionDraft) => void;
  deleteTransaction: (id: string) => void;
  addRecurringRule: (draft: RecurringDraft) => void;
  updateRecurringRule: (id: string, draft: RecurringDraft) => void;
  toggleRecurringRule: (id: string, active: boolean) => void;
  deleteRecurringRule: (id: string) => void;
  confirmRecurringRule: (rule: RecurringRule, amountCents?: number) => void;
  skipRecurringRule: (rule: RecurringRule) => void;
  setSetting: (key: string, value: string) => void;
  getAccountBalance: (id: string) => number;
  exportBackup: () => BackupPayload;
  importBackup: (payload: BackupPayload) => void;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export function FinanceProvider({ children }: PropsWithChildren): ReactElement {
  const [repositories] = useState<FinanceRepositories>(() => createRepositories(getDatabase()));
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [settings, setSettings] = useState<Record<string, string | null>>({});

  const refresh = (): void => {
    try {
      setError(null);
      setAccounts(repositories.accounts.findAll());
      setCategories(repositories.categories.findAll());
      setTransactions(repositories.transactions.findAll());
      setRecurringRules(repositories.recurring.findAll());
      const nextSettings = repositories.settings.all();
      setSettings(nextSettings);
      Appearance.setColorScheme(nextSettings.appearance === 'light' || nextSettings.appearance === 'dark' ? nextSettings.appearance : null);
      setHasCompletedOnboarding(nextSettings.onboarding_completed === 'true');
    } catch (refreshError) {
      console.error(refreshError);
      setError('No se han podido cargar tus datos.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const completeOnboarding = (mainAccount: AccountDraft, savingsAccount?: AccountDraft): void => {
    try {
      repositories.db.withTransactionSync(() => {
        repositories.accounts.create(mainAccount);
        if (savingsAccount) {
          repositories.accounts.create(savingsAccount);
        }
        repositories.settings.set('onboarding_completed', 'true');
        repositories.settings.set('currency', 'EUR');
        repositories.settings.set('locale', 'es-ES');
      });
      setHasCompletedOnboarding(true);
      refresh();
    } catch (saveError) {
      console.error(saveError);
      setError('No se ha podido preparar la aplicación.');
      throw saveError;
    }
  };

  const addAccount = (draft: AccountDraft): void => {
    repositories.accounts.create(draft);
    refresh();
  };

  const updateAccount = (id: string, draft: Pick<AccountDraft, 'name' | 'type'>): void => {
    repositories.accounts.update(id, draft);
    refresh();
  };

  const archiveAccount = (id: string): void => {
    repositories.accounts.archive(id);
    refresh();
  };

  const restoreAccount = (id: string): void => {
    repositories.accounts.restore(id);
    refresh();
  };

  const addCategory = (draft: CategoryDraft): void => {
    repositories.categories.create(draft);
    refresh();
  };

  const updateCategory = (id: string, name: string): void => {
    repositories.categories.updateName(id, name);
    refresh();
  };

  const archiveCategory = (id: string): void => {
    repositories.categories.archive(id);
    refresh();
  };

  const restoreCategory = (id: string): void => {
    repositories.categories.restore(id);
    refresh();
  };

  const addTransaction = (draft: TransactionDraft): void => {
    repositories.transactions.create(draft);
    refresh();
  };

  const addTransactionWithRecurring = (transactionDraft: TransactionDraft, recurringDraft: RecurringDraft): void => {
    repositories.db.withTransactionSync(() => {
      const rule = repositories.recurring.create(recurringDraft);
      repositories.transactions.create({ ...transactionDraft, recurringRuleId: rule.id });
    });
    refresh();
  };

  const updateTransaction = (id: string, draft: TransactionDraft): void => {
    repositories.transactions.update(id, draft);
    refresh();
  };

  const deleteTransaction = (id: string): void => {
    repositories.transactions.delete(id);
    refresh();
  };

  const addRecurringRule = (draft: RecurringDraft): void => {
    repositories.recurring.create(draft);
    refresh();
  };

  const updateRecurringRule = (id: string, draft: RecurringDraft): void => {
    repositories.recurring.update(id, draft);
    refresh();
  };

  const toggleRecurringRule = (id: string, active: boolean): void => {
    repositories.recurring.setActive(id, active);
    refresh();
  };

  const deleteRecurringRule = (id: string): void => {
    repositories.recurring.delete(id);
    refresh();
  };

  const confirmRecurringRule = (rule: RecurringRule, amountCents = rule.amountCents): void => {
    const now = rule.nextDueDate;
    repositories.db.withTransactionSync(() => {
      repositories.transactions.create({
        type: 'expense',
        amountCents,
        direction: 'out',
        accountId: rule.accountId,
        destinationAccountId: null,
        categoryId: rule.categoryId,
        title: rule.name,
        note: rule.note,
        occurredOn: now,
        recurringRuleId: rule.id,
      });
      repositories.recurring.updateNextDueDate(rule.id, nextRecurringDate(rule));
    });
    refresh();
  };

  const skipRecurringRule = (rule: RecurringRule): void => {
    repositories.recurring.updateNextDueDate(rule.id, nextRecurringDate(rule));
    refresh();
  };

  const setSetting = (key: string, value: string): void => {
    repositories.settings.set(key, value);
    refresh();
  };

  const exportBackup = (): BackupPayload => repositories.backup.exportData();

  const importBackup = (payload: BackupPayload): void => {
    repositories.backup.replaceData(payload);
    refresh();
  };

  const getAccountBalance = (id: string): number => {
    const account = accounts.find((candidate) => candidate.id === id);
    return account ? calculateAccountBalance(account, transactions) : 0;
  };

  return (
    <FinanceContext.Provider
      value={{
        isLoading,
        error,
        hasCompletedOnboarding,
        accounts,
        categories,
        transactions,
        recurringRules,
        settings,
        refresh,
        completeOnboarding,
        addAccount,
        updateAccount,
        archiveAccount,
        restoreAccount,
        addCategory,
        updateCategory,
        archiveCategory,
        restoreCategory,
        addTransaction,
        addTransactionWithRecurring,
        updateTransaction,
        deleteTransaction,
        addRecurringRule,
        updateRecurringRule,
        toggleRecurringRule,
        deleteRecurringRule,
        confirmRecurringRule,
        skipRecurringRule,
        setSetting,
        getAccountBalance,
        exportBackup,
        importBackup,
      }}>
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance debe utilizarse dentro de FinanceProvider');
  }
  return context;
}

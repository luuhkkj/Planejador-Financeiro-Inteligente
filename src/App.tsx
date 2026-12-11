import { useEffect, useRef, useState } from 'react'
import { legacyDemoGoals, legacyDemoTransactions } from './data/demoData'
import type {
  Goal,
  GoalContribution,
  InstallmentDebt,
  RecurringTransaction,
  Transaction,
} from './data/demoData'
import type { Page, Theme } from './types'
import { PageHeader, Sidebar } from './components/Common'
import {
  GoalContributionModal,
  GoalModal,
  InstallmentDebtModal,
  TransactionModal,
} from './components/Modals'
import { AssistantPage } from './pages/AssistantPage'
import { GoalsPage } from './pages/GoalsPage'
import { InstallmentDebtsPage } from './pages/InstallmentDebtsPage'
import { MovementsPage } from './pages/MovementsPage'
import { OverviewPage } from './pages/OverviewPage'
import { PlanningPage } from './pages/PlanningPage'
import { SettingsPage } from './pages/SettingsPage'
import { SimulatorPage } from './pages/SimulatorPage'
import {
  currency,
  dateBR,
  dateForMonth,
  getAccountBalanceAtDate,
  getInstallmentAmount,
  getInstallmentDueDate,
  getGoalContributionsThroughDate,
  getMonthlyDebtForecast,
  getNextDueDate,
  getPendingRecurringOccurrences,
  getRecurringForecastForMonth,
  getRecurringPlanForMonth,
  getRemainingDebtAmount,
  monthKey,
  readStored,
  readStoredRecords,
  todayISO,
} from './utils/finance'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

const pages: Page[] = [
  'overview',
  'income',
  'movements',
  'planning',
  'debts',
  'goals',
  'simulator',
  'assistant',
  'settings',
]

function isPage(value: unknown): value is Page {
  return typeof value === 'string' && pages.some((page) => page === value)
}

function getStoredTheme(): Theme {
  const storedTheme = localStorage.getItem('compasso:theme')
  return storedTheme === 'dark' || storedTheme === '"dark"' ? 'dark' : 'light'
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const [year, month, day] = value.split('-').map(Number)
  return dateForMonth(year, month, day) === value
}

function isTransaction(value: unknown): value is Transaction {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.description === 'string' &&
    typeof value.category === 'string' &&
    isValidDate(value.date) &&
    (value.type === 'Entrada' || value.type === 'Saída') &&
    typeof value.amount === 'number' &&
    Number.isFinite(value.amount) &&
    value.amount > 0 &&
    (value.recurringId === undefined ||
      typeof value.recurringId === 'string') &&
    (value.recurringOccurrenceDate === undefined ||
      isValidDate(value.recurringOccurrenceDate)) &&
    (value.status === undefined ||
      value.status === 'pending' ||
      value.status === 'completed') &&
    (value.installmentDebtId === undefined ||
      typeof value.installmentDebtId === 'string') &&
    (value.installmentNumber === undefined ||
      (Number.isInteger(value.installmentNumber) &&
        Number(value.installmentNumber) > 0)) &&
    (value.installmentPaidCountBefore === undefined ||
      (Number.isInteger(value.installmentPaidCountBefore) &&
        Number(value.installmentPaidCountBefore) >= 0)) &&
    (value.installmentDueDateBefore === undefined ||
      isValidDate(value.installmentDueDateBefore))
  )
}

function normalizeFutureRecurringTransactions(
  transactions: Transaction[],
  today: string,
) {
  const normalized: Transaction[] = transactions.map((item) => {
    const occurrenceDate = item.recurringOccurrenceDate ?? item.date
      return item.recurringId &&
        occurrenceDate > today &&
        item.date > today &&
        item.status !== 'pending'
        ? { ...item, status: 'pending' as const }
        : item
  })
  const occurrenceGroups = new Map<string, number[]>()
  normalized.forEach((item, index) => {
    if (!item.recurringId) return
    const key = `${item.recurringId}:${item.recurringOccurrenceDate ?? item.date}`
    occurrenceGroups.set(key, [...(occurrenceGroups.get(key) ?? []), index])
  })

  return normalized.map((item, index) => {
    if (!item.recurringId) return item
    const key = `${item.recurringId}:${item.recurringOccurrenceDate ?? item.date}`
    const matchingIndexes = occurrenceGroups.get(key) ?? []
    if (matchingIndexes.length < 2) return item
    const primaryIndex =
      matchingIndexes.find(
        (matchingIndex) => normalized[matchingIndex].status !== 'pending',
      ) ?? matchingIndexes[0]
    return index === primaryIndex
      ? item
      : { ...item, status: 'pending' as const }
  })
}

function isRecurringTransaction(value: unknown): value is RecurringTransaction {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.description === 'string' &&
    typeof value.category === 'string' &&
    isValidDate(value.startDate) &&
    (value.dayOfMonth === undefined ||
      (Number.isInteger(value.dayOfMonth) &&
        Number(value.dayOfMonth) >= 1 &&
        Number(value.dayOfMonth) <= 31)) &&
    (value.flexibleDate === undefined ||
      typeof value.flexibleDate === 'boolean') &&
    (value.type === 'Entrada' || value.type === 'Saída') &&
    typeof value.amount === 'number' &&
    Number.isFinite(value.amount) &&
    value.amount > 0 &&
    (value.skippedDates === undefined ||
      (Array.isArray(value.skippedDates) &&
        value.skippedDates.every(isValidDate)))
  )
}

function isInstallmentDebt(value: unknown): value is InstallmentDebt {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.description === 'string' &&
    typeof value.totalAmount === 'number' &&
    Number.isFinite(value.totalAmount) &&
    value.totalAmount > 0 &&
    Number.isInteger(value.installmentCount) &&
    Number(value.installmentCount) > 0 &&
    Number.isInteger(value.paidInstallments) &&
    Number(value.paidInstallments) >= 0 &&
    Number(value.paidInstallments) <= Number(value.installmentCount) &&
    isValidDate(value.dueDate) &&
    Number.isInteger(value.dueDay) &&
    Number(value.dueDay) >= 1 &&
    Number(value.dueDay) <= 31
  )
}

function isGoal(value: unknown): value is Goal {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.current !== 'number' ||
    !Number.isFinite(value.current) ||
    value.current < 0 ||
    typeof value.target !== 'number' ||
    !Number.isFinite(value.target) ||
    value.target <= 0 ||
    value.current > value.target ||
    !isValidDate(value.deadline) ||
    !['Alta', 'Média', 'Baixa'].includes(String(value.priority)) ||
    typeof value.icon !== 'string'
  ) {
    return false
  }

  return (
    value.contributions === undefined ||
    (Array.isArray(value.contributions) &&
      value.contributions.every(
        (contribution) =>
          isRecord(contribution) &&
          typeof contribution.id === 'string' &&
          typeof contribution.amount === 'number' &&
          Number.isFinite(contribution.amount) &&
          contribution.amount > 0 &&
          isValidDate(contribution.date),
      ))
  )
}

function getGoalContributionsForMonth(goals: Goal[], month: string) {
  const totalCents = goals.reduce(
    (sum, goal) =>
      sum +
      (goal.contributions ?? [])
        .filter((contribution) => monthKey(contribution.date) === month)
        .reduce(
          (goalSum, contribution) =>
            goalSum + Math.round(contribution.amount * 100),
          0,
        ),
    0,
  )
  return totalCents / 100
}

function monthsBetween(earliest: string, current: string) {
  const result: string[] = []
  let [year, month] = earliest.split('-').map(Number)
  const [currentYear, currentMonth] = current.split('-').map(Number)
  while (year < currentYear || (year === currentYear && month < currentMonth)) {
    result.push(`${year}-${String(month).padStart(2, '0')}`)
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
  return result
}

export default function App() {
  const [activePage, setActivePage] = useState<Page>(() => {
    const storedPage = readStored<unknown>('compasso:active-page', 'overview')
    return isPage(storedPage) ? storedPage : 'overview'
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [transactionModal, setTransactionModal] = useState(false)
  const [editingTransactionId, setEditingTransactionId] = useState<
    string | null
  >(null)
  const [debtModal, setDebtModal] = useState(false)
  const [editingDebtId, setEditingDebtId] = useState<string | null>(null)
  const [goalModal, setGoalModal] = useState(false)
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null)
  const [goalContributionId, setGoalContributionId] = useState<string | null>(
    null,
  )
  const [toast, setToast] = useState('')
  const [theme, setTheme] = useState<Theme>(getStoredTheme)
  const recurringOccurrenceLocks = useRef(new Set<string>())
  const goalContributionLocks = useRef(new Set<string>())
  const transactionActionLocks = useRef(new Set<string>())
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    normalizeFutureRecurringTransactions(
      readStoredRecords('compasso:transactions', legacyDemoTransactions),
      todayISO(),
    ),
  )
  const [recurringTransactions, setRecurringTransactions] = useState<
    RecurringTransaction[]
  >(() => readStored('compasso:recurring-transactions', []))
  const [installmentDebts, setInstallmentDebts] = useState<InstallmentDebt[]>(
    () => readStored('compasso:installment-debts', []),
  )
  const installmentPaymentLocks = useRef(new Map<string, number>())
  const [today, setToday] = useState(todayISO)
  const [selectedMonth, setSelectedMonth] = useState(() =>
    monthKey(todayISO()),
  )
  const previousCurrentMonth = useRef(monthKey(todayISO()))
  const [goals, setGoals] = useState<Goal[]>(() =>
    readStoredRecords('compasso:goals', legacyDemoGoals),
  )

  useEffect(() => {
    const interval = window.setInterval(() => setToday(todayISO()), 60000)
    return () => window.clearInterval(interval)
  }, [])
  useEffect(() => {
    localStorage.removeItem('compasso:opening-balance')
  }, [])
  useEffect(() => {
    const currentMonth = monthKey(today)
    if (currentMonth !== previousCurrentMonth.current) {
      setSelectedMonth((selected) =>
        selected === previousCurrentMonth.current ? currentMonth : selected,
      )
      previousCurrentMonth.current = currentMonth
    }
  }, [today])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('compasso:theme', JSON.stringify(theme))
  }, [theme])
  useEffect(() => {
    localStorage.setItem('compasso:active-page', JSON.stringify(activePage))
  }, [activePage])
  useEffect(() => {
    localStorage.setItem('compasso:transactions', JSON.stringify(transactions))
    recurringOccurrenceLocks.current.clear()
    transactionActionLocks.current.clear()
  }, [transactions])
  useEffect(() => {
    localStorage.setItem(
      'compasso:recurring-transactions',
      JSON.stringify(recurringTransactions),
    )
  }, [recurringTransactions])
  useEffect(() => {
    localStorage.setItem(
      'compasso:installment-debts',
      JSON.stringify(installmentDebts),
    )
  }, [installmentDebts])
  useEffect(() => {
    for (const [id, paidInstallments] of installmentPaymentLocks.current) {
      const debt = installmentDebts.find((item) => item.id === id)
      if (!debt || debt.paidInstallments !== paidInstallments) {
        installmentPaymentLocks.current.delete(id)
      }
    }
  }, [installmentDebts])
  useEffect(() => {
    localStorage.setItem('compasso:goals', JSON.stringify(goals))
    goalContributionLocks.current.clear()
  }, [goals])
  useEffect(() => {
    const navigateMovements = () => setActivePage('movements')
    const navigateSettings = () => setActivePage('settings')
    window.addEventListener('compasso:navigate-movements', navigateMovements)
    window.addEventListener('compasso:navigate-settings', navigateSettings)
    return () => {
      window.removeEventListener(
        'compasso:navigate-movements',
        navigateMovements,
      )
      window.removeEventListener('compasso:navigate-settings', navigateSettings)
    }
  }, [])
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const selectedMonthTransactions = transactions.filter(
    (item) =>
      monthKey(item.date) === selectedMonth &&
      item.date <= today &&
      item.status !== 'pending',
  )
  const income = selectedMonthTransactions
    .filter((item) => item.type === 'Entrada')
    .reduce((sum, item) => sum + item.amount, 0)
  const expenses = selectedMonthTransactions
    .filter((item) => item.type === 'Saída')
    .reduce((sum, item) => sum + item.amount, 0)
  const currentMonthKey = monthKey(today)
  const earliestDataMonth = [
    ...transactions.map((item) =>
      monthKey(item.recurringOccurrenceDate ?? item.date),
    ),
    ...recurringTransactions.map((item) => monthKey(item.startDate)),
  ].sort()[0]
  const pastMonths = earliestDataMonth
    ? monthsBetween(earliestDataMonth, currentMonthKey)
    : []
  const currentAccountBalance =
    getAccountBalanceAtDate(transactions, today) -
    getGoalContributionsThroughDate(goals, today)
  const currentMonthTransactions = transactions.filter(
    (item) =>
      monthKey(item.date) === currentMonthKey &&
      item.date <= today &&
      item.status !== 'pending',
  )
  const currentMonthIncome = currentMonthTransactions
    .filter((item) => item.type === 'Entrada')
    .reduce((sum, item) => sum + item.amount, 0)
  const currentMonthExpenses = currentMonthTransactions
    .filter((item) => item.type === 'Saída')
    .reduce((sum, item) => sum + item.amount, 0)
  const currentMonthInstallmentForecast = getMonthlyDebtForecast(
    installmentDebts,
    currentMonthKey,
    today,
  )
  const recurringForecast = getRecurringForecastForMonth(
    recurringTransactions,
    transactions,
    currentMonthKey,
    today,
  )
  const currentMonthRecurringForecast = recurringForecast
  const selectedMonthInstallmentForecast = getMonthlyDebtForecast(
    installmentDebts,
    selectedMonth,
    today,
  )
  const selectedMonthRecurringPlan = getRecurringPlanForMonth(
    recurringTransactions,
    transactions,
    selectedMonth,
    today,
  )
  const selectedMonthPlannedTransactions = transactions.filter((item) => {
    if (item.status === 'pending' && item.recurringId) return false
    const plannedDate = item.recurringId
      ? item.recurringOccurrenceDate ?? item.date
      : item.date
    return monthKey(plannedDate) === selectedMonth
  })
  const selectedMonthPendingTransactions = transactions.filter(
    (item) =>
      !item.recurringId &&
      monthKey(item.date) === selectedMonth &&
      (item.status === 'pending' || item.date > today),
  )
  const pendingIncome =
    selectedMonthRecurringPlan.income +
    selectedMonthPendingTransactions
      .filter((item) => item.type === 'Entrada')
      .reduce((sum, item) => sum + item.amount, 0)
  const pendingExpenses =
    selectedMonthRecurringPlan.expenses +
    selectedMonthPendingTransactions
      .filter((item) => item.type === 'Saída')
      .reduce((sum, item) => sum + item.amount, 0) +
    selectedMonthInstallmentForecast
  const plannedIncome =
    selectedMonthPlannedTransactions
      .filter((item) => item.type === 'Entrada')
      .reduce((sum, item) => sum + item.amount, 0) +
    selectedMonthRecurringPlan.income
  const plannedExpenses =
    selectedMonthPlannedTransactions
      .filter((item) => item.type === 'Saída')
      .reduce((sum, item) => sum + item.amount, 0) +
    selectedMonthRecurringPlan.expenses +
    selectedMonthInstallmentForecast
  const selectedMonthGoalContributions = getGoalContributionsForMonth(
    goals,
    selectedMonth,
  )
  const pendingRecurringOccurrences = getPendingRecurringOccurrences(
    recurringTransactions,
    transactions,
    today,
  )
  const pendingRecurringArrears = pendingRecurringOccurrences
    .filter((item) => item.date < today)
    .reduce(
      (total, item) =>
        total + (item.type === 'Entrada' ? item.amount : -item.amount),
      0,
    )
  const scheduledTransactionNet = transactions
    .filter(
      (item) =>
        monthKey(item.date) === currentMonthKey &&
        item.date > today &&
        item.status !== 'pending',
    )
    .reduce(
      (total, item) =>
        total + (item.type === 'Entrada' ? item.amount : -item.amount),
      0,
    )
  const scheduledTransactionIncome = transactions
    .filter(
      (item) =>
        item.type === 'Entrada' &&
        monthKey(item.date) === currentMonthKey &&
        item.date > today &&
        item.status !== 'pending',
    )
    .reduce((total, item) => total + item.amount, 0)
  const scheduledTransactionExpenses = transactions
    .filter(
      (item) =>
        item.type === 'Saída' &&
        monthKey(item.date) === currentMonthKey &&
        item.date > today &&
        item.status !== 'pending',
    )
    .reduce((total, item) => total + item.amount, 0)
  const currentMonthProjectedBalance =
    currentAccountBalance +
    currentMonthRecurringForecast.income -
    currentMonthRecurringForecast.expenses +
    pendingRecurringArrears +
    scheduledTransactionNet -
    currentMonthInstallmentForecast

  function saveTransaction(
    item: Omit<Transaction, 'id' | 'recurringId' | 'recurringOccurrenceDate'>,
    repeatsMonthly: boolean,
    flexibleDate: boolean,
  ) {
    if (editingTransactionId) {
      setTransactions((current) =>
        current.map((transaction) =>
          transaction.id === editingTransactionId
            ? {
                ...transaction,
                ...item,
                recurringId: transaction.recurringId,
                recurringOccurrenceDate: transaction.recurringId
                  ? transaction.recurringOccurrenceDate ?? transaction.date
                  : undefined,
              }
            : transaction,
        ),
      )
      setEditingTransactionId(null)
      setTransactionModal(false)
      setToast('Movimentação atualizada.')
      return
    }
    if (repeatsMonthly) {
      const recurring: RecurringTransaction = {
        ...item,
        id: crypto.randomUUID(),
        startDate: item.date,
        dayOfMonth: flexibleDate ? undefined : Number(item.date.slice(-2)),
        flexibleDate: flexibleDate || undefined,
      }
      setRecurringTransactions((current) => [...current, recurring])
      setToast(
        item.type === 'Entrada'
          ? 'Renda fixa cadastrada e incluída no planejamento mensal.'
          : `Despesa fixa cadastrada. Próxima previsão: ${dateBR(getNextDueDate(recurring, today))}.`,
      )
    } else {
      setTransactions((current) => [
        { ...item, id: crypto.randomUUID() },
        ...current,
      ])
      setToast('Movimentação adicionada com sucesso.')
    }
    setTransactionModal(false)
  }
  function saveGoal(goal: Omit<Goal, 'id'>) {
    if (editingGoalId) {
      setGoals((current) =>
        current.map((item) =>
          item.id === editingGoalId
            ? {
                ...item,
                ...goal,
                current: item.current,
                contributions: item.contributions,
                icon: item.icon,
              }
            : item,
        ),
      )
      setEditingGoalId(null)
      setGoalModal(false)
      setToast('Meta atualizada. O histórico de aportes foi mantido.')
      return
    }
    setGoals((current) => [
      ...current,
      {
        ...goal,
        contributions: goal.contributions ?? [],
        id: crypto.randomUUID(),
      },
    ])
    setGoalModal(false)
    setToast('Meta criada com sucesso.')
  }
  function confirmRecurringOccurrence(
    recurringId: string,
    occurrenceDate: string,
  ) {
    if (!isValidDate(occurrenceDate)) {
      setToast('Data da ocorrência inválida.')
      return
    }
    const recurring = recurringTransactions.find(
      (item) => item.id === recurringId,
    )
    if (!recurring) {
      setToast('Essa recorrência não está mais cadastrada.')
      return
    }
    if (recurring.skippedDates?.includes(occurrenceDate)) {
      setToast('Reative a ocorrência antes de marcá-la como paga.')
      return
    }
        if (
      occurrenceDate > today &&
      !window.confirm(
        `Essa ocorrência está prevista para ${dateBR(occurrenceDate)}. Confirmar agora, antes da data?`,
      )
    ) {
      return
    }
    const occurrenceKey = `${recurringId}:${occurrenceDate}`
    if (recurringOccurrenceLocks.current.has(occurrenceKey)) return
    recurringOccurrenceLocks.current.add(occurrenceKey)
    if (
      transactions.some(
        (item) =>
          item.recurringId === recurringId &&
          (item.recurringOccurrenceDate ?? item.date) === occurrenceDate &&
          item.status !== 'pending',
      )
    ) {
      recurringOccurrenceLocks.current.delete(occurrenceKey)
      return
    }
    const newTransactionId = crypto.randomUUID()
    setTransactions((current) => {
      const matchingOccurrences = current.filter(
        (item) =>
          item.recurringId === recurringId &&
          (item.recurringOccurrenceDate ?? item.date) === occurrenceDate,
      )
      if (matchingOccurrences.some((item) => item.status !== 'pending')) {
        return current
      }
      const pendingOccurrence = matchingOccurrences[0]
      if (pendingOccurrence) {
        return current.map((item) =>
          item.id === pendingOccurrence.id
            ? { ...item, date: today, status: 'completed' }
            : item,
        )
      }
      return [
        {
          id: newTransactionId,
          recurringId,
          recurringOccurrenceDate: occurrenceDate,
          description: recurring.description,
          category: recurring.category,
          date: today,
          type: recurring.type,
          amount: recurring.amount,
          status: 'completed',
        },
        ...current,
      ]
    })
    setToast(
      `${recurring.type === 'Entrada' ? 'Receita marcada como recebida' : 'Despesa marcada como paga'} na data prevista.`,
    )
  }
  function undoRecurringOccurrence(
    recurringId: string,
    occurrenceDate: string,
  ) {
    const transaction = transactions.find(
      (item) =>
        item.recurringId === recurringId &&
        item.status !== 'pending' &&
        (item.recurringOccurrenceDate ?? item.date) === occurrenceDate,
    )
    if (!transaction) return
    setTransactions((current) =>
      current.map((item) =>
        item.id === transaction.id
          ? { ...item, date: occurrenceDate, status: 'pending' as const }
          : item,
      ),
    )
    setRecurringTransactions((current) =>
      current.map((item) =>
        item.id === recurringId
          ? {
              ...item,
              skippedDates: (item.skippedDates ?? []).filter(
                (date) => date !== occurrenceDate,
              ),
            }
          : item,
      ),
    )
    setToast('Marcação desfeita; a ocorrência voltou a ficar pendente.')
  }
  function skipRecurringOccurrence(
    recurringId: string,
    occurrenceDate: string,
  ) {
    if (!isValidDate(occurrenceDate) || occurrenceDate > today) return
    const recurring = recurringTransactions.find(
      (item) => item.id === recurringId,
    )
    if (!recurring) return
    if (
      transactions.some(
        (item) =>
          item.recurringId === recurringId &&
          item.status !== 'pending' &&
          (item.recurringOccurrenceDate ?? item.date) === occurrenceDate,
      )
    ) {
      setToast('Desfaça o pagamento antes de marcar como não ocorrida.')
      return
    }
    setRecurringTransactions((current) =>
      current.map((item) =>
        item.id === recurringId
          ? {
              ...item,
              skippedDates: [
                ...new Set([...(item.skippedDates ?? []), occurrenceDate]),
              ],
            }
          : item,
      ),
    )
    setToast('Ocorrência ignorada; a recorrência continua ativa.')
  }
  function restoreRecurringOccurrence(
    recurringId: string,
    occurrenceDate: string,
  ) {
    setRecurringTransactions((current) =>
      current.map((item) =>
        item.id === recurringId
          ? {
              ...item,
              skippedDates: (item.skippedDates ?? []).filter(
                (date) => date !== occurrenceDate,
              ),
            }
          : item,
      ),
    )
    setToast('Ocorrência reativada e incluída novamente no planejamento.')
  }
  function editTransaction(id: string) {
    setEditingTransactionId(id)
    setTransactionModal(true)
  }
  function addGoalContribution(id: string, amount: number) {
    if (goalContributionLocks.current.has(id)) return
    goalContributionLocks.current.add(id)
    const goal = goals.find((item) => item.id === id)
    if (!goal) {
      goalContributionLocks.current.delete(id)
      return
    }
    const amountCents = Math.round(amount * 100)
    const currentCents = Math.round(goal.current * 100)
    const targetCents = Math.round(goal.target * 100)
    if (amountCents <= 0 || currentCents + amountCents > targetCents) {
      goalContributionLocks.current.delete(id)
      setToast(
        'O valor do aporte não pode ultrapassar o que falta para a meta.',
      )
      return
    }
    const contribution: GoalContribution = {
      id: crypto.randomUUID(),
      amount: amountCents / 100,
      date: today,
    }
    setGoals((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              current: (currentCents + amountCents) / 100,
              contributions: [...(item.contributions ?? []), contribution],
            }
          : item,
      ),
    )
    setGoalContributionId(null)
    setToast('Aporte adicionado à meta.')
  }
  function undoGoalContribution(goalId: string, contributionId: string) {
    const goal = goals.find((item) => item.id === goalId)
    const contribution = goal?.contributions?.find(
      (item) => item.id === contributionId,
    )
    if (!goal || !contribution) return
    const contributionCents = Math.round(contribution.amount * 100)
    setGoals((current) =>
      current.map((item) => {
        if (item.id !== goalId) return item
        const currentContribution = item.contributions?.find(
          (entry) => entry.id === contributionId,
        )
        if (!currentContribution) return item
        return {
          ...item,
          current:
            Math.max(
              0,
              Math.round(item.current * 100) -
                Math.round(currentContribution.amount * 100),
            ) / 100,
          contributions: (item.contributions ?? []).filter(
            (entry) => entry.id !== contributionId,
          ),
        }
      }),
    )
    setToast(
      `Aporte de ${currency(contributionCents / 100)} removido; o saldo disponível foi atualizado.`,
    )
  }
  function saveInstallmentDebt(debt: Omit<InstallmentDebt, 'id'>) {
    if (editingDebtId) {
      setInstallmentDebts((current) =>
        current.map((item) =>
          item.id === editingDebtId ? { ...item, ...debt } : item,
        ),
      )
      setEditingDebtId(null)
      setDebtModal(false)
      setToast('Parcelamento atualizado. Pagamentos registrados foram mantidos.')
      return
    }
    setInstallmentDebts((current) => [
      ...current,
      { ...debt, id: crypto.randomUUID() },
    ])
    setDebtModal(false)
    setToast('Parcelamento cadastrado com sucesso.')
  }
  function recordInstallmentPayment(id: string) {
    const debt = installmentDebts.find((item) => item.id === id)
    if (
      !debt ||
      debt.paidInstallments >= debt.installmentCount ||
      installmentPaymentLocks.current.has(id)
    )
      return
    installmentPaymentLocks.current.set(id, debt.paidInstallments)
    const installmentNumber = debt.paidInstallments + 1
    const amount = getInstallmentAmount(debt, installmentNumber)
    setTransactions((current) => [
      {
        id: crypto.randomUUID(),
        description: `${debt.description} - parcela ${installmentNumber}/${debt.installmentCount}`,
        category: 'Parcelamentos e Dívidas',
        date: today,
        type: 'Saída',
        amount,
        installmentDebtId: id,
        installmentNumber,
        installmentPaidCountBefore: debt.paidInstallments,
        installmentDueDateBefore: debt.dueDate,
      },
      ...current,
    ])
    setInstallmentDebts((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              paidInstallments: item.paidInstallments + 1,
              dueDate: getInstallmentDueDate(item, 1),
            }
          : item,
      ),
    )
    setToast('Pagamento registrado nas movimentações.')
  }
  function settleInstallmentDebtEarly(id: string) {
    const debt = installmentDebts.find((item) => item.id === id)
    if (
      !debt ||
      debt.paidInstallments >= debt.installmentCount ||
      installmentPaymentLocks.current.has(id)
    )
      return
    installmentPaymentLocks.current.set(id, debt.paidInstallments)
    const remainingAmount = getRemainingDebtAmount(debt)
    const remainingCount = debt.installmentCount - debt.paidInstallments
    if (
      !window.confirm(
        `Registrar a quitação antecipada de ${debt.description} pelo total das ${remainingCount} parcelas restantes (${currency(remainingAmount)})? O cálculo não considera descontos da instituição.`,
      )
    ) {
      installmentPaymentLocks.current.delete(id)
      return
    }
    setTransactions((current) => [
      {
        id: crypto.randomUUID(),
        description: `Quitação antecipada - ${debt.description}`,
        category: 'Parcelamentos e Dívidas',
        date: today,
        type: 'Saída',
        amount: remainingAmount,
        installmentDebtId: id,
        installmentPaidCountBefore: debt.paidInstallments,
        installmentDueDateBefore: debt.dueDate,
      },
      ...current,
    ])
    setInstallmentDebts((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, paidInstallments: item.installmentCount }
          : item,
      ),
    )
    setToast('Quitação antecipada registrada nas movimentações.')
  }
  function deleteInstallmentDebt(id: string) {
    const debt = installmentDebts.find((item) => item.id === id)
    if (
      !debt ||
      !window.confirm(
        `Excluir o parcelamento "${debt.description}"? Pagamentos já registrados continuam no histórico.`,
      )
    )
      return
    setInstallmentDebts((current) => current.filter((item) => item.id !== id))
    setToast('Parcelamento excluído.')
  }
  function editInstallmentDebt(id: string) {
    setEditingDebtId(id)
    setDebtModal(true)
  }
  function getInstallmentPaymentRollback(transaction: Transaction) {
    const possibleDebts = transaction.installmentDebtId
      ? installmentDebts.filter(
          (debt) => debt.id === transaction.installmentDebtId,
        )
      : transaction.category === 'Parcelamentos e Dívidas'
        ? installmentDebts
        : []

    for (const debt of possibleDebts) {
      const regularPaymentMatch = transaction.installmentNumber
        ? transaction.installmentNumber <= debt.installmentCount
        : transaction.description.startsWith(`${debt.description} - parcela `)
      const earlySettlementMatch =
        transaction.installmentDebtId && !transaction.installmentNumber
          ? transaction.installmentPaidCountBefore !== undefined
          : transaction.description === `Quitação antecipada - ${debt.description}`

      if (regularPaymentMatch) {
        const installmentNumber =
          transaction.installmentNumber ??
          Number(
            transaction.description
              .slice(`${debt.description} - parcela `.length)
              .split('/')[0],
          )
        const paidCountBefore =
          transaction.installmentPaidCountBefore ?? installmentNumber - 1
        const expectedPaidCount = paidCountBefore + 1
        return {
          debt,
          paidCountBefore,
          expectedPaidCount,
          dueDateBefore:
            transaction.installmentDueDateBefore ??
            getInstallmentDueDate(debt, -1),
          canUndo:
            installmentNumber === expectedPaidCount &&
            debt.paidInstallments === expectedPaidCount,
        }
      }

      if (earlySettlementMatch) {
        let paidCountBefore = transaction.installmentPaidCountBefore
        if (paidCountBefore === undefined) {
          paidCountBefore = Array.from(
            { length: debt.installmentCount },
            (_, index) => index,
          ).find(
            (paidCount) =>
              Math.round(
                getRemainingDebtAmount({
                  ...debt,
                  paidInstallments: paidCount,
                }) * 100,
              ) === Math.round(transaction.amount * 100),
          )
        }
        return {
          debt,
          paidCountBefore,
          expectedPaidCount: debt.installmentCount,
          dueDateBefore: transaction.installmentDueDateBefore ?? debt.dueDate,
          canUndo:
            paidCountBefore !== undefined &&
            debt.paidInstallments === debt.installmentCount,
        }
      }
    }

    return undefined
  }
  function deleteTransaction(id: string) {
    const transaction = transactions.find((item) => item.id === id)
    if (!transaction || transactionActionLocks.current.has(id)) return
    transactionActionLocks.current.add(id)

    if (transaction?.recurringId) {
      const occurrenceDate =
        transaction.recurringOccurrenceDate ?? transaction.date
      if (transaction.status === 'pending') {
        transactionActionLocks.current.delete(id)
        return
      }
      setTransactions((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, date: occurrenceDate, status: 'pending' as const }
            : item,
        ),
      )
      setRecurringTransactions((current) =>
        current.map((item) =>
          item.id === transaction.recurringId
            ? {
                ...item,
                skippedDates: (item.skippedDates ?? []).filter(
                  (date) => date !== occurrenceDate,
                ),
              }
            : item,
        ),
      )
      setToast('Pagamento removido; a ocorrência voltou a ficar pendente.')
      return
    }

    const installmentRollback = getInstallmentPaymentRollback(transaction)
    if (installmentRollback) {
      const paidCountBefore = installmentRollback.paidCountBefore
      if (
        !installmentRollback.canUndo ||
        paidCountBefore === undefined
      ) {
        transactionActionLocks.current.delete(id)
        setToast(
          'Desfaça os pagamentos mais recentes do parcelamento antes de remover esta parcela.',
        )
        return
      }
      setInstallmentDebts((current) =>
        current.map((debt) =>
          debt.id === installmentRollback.debt.id
            ? {
                ...debt,
                paidInstallments: paidCountBefore,
                dueDate: installmentRollback.dueDateBefore,
              }
            : debt,
        ),
      )
      setTransactions((current) => current.filter((item) => item.id !== id))
      setToast('Pagamento desfeito; o saldo e o parcelamento foram atualizados.')
      return
    }

    if (
      !window.confirm(
        `Excluir "${transaction.description}"? Essa ação não pode ser desfeita.`,
      )
    ) {
      transactionActionLocks.current.delete(id)
      return
    }
    setTransactions((current) => current.filter((item) => item.id !== id))
    setToast('Movimentação removida.')

  }

  function deleteRecurringTransaction(id: string) {
    const recurring = recurringTransactions.find((item) => item.id === id)
    if (!recurring) return
    if (
      !window.confirm(
        `Encerrar "${recurring.description}"? As previsões dos próximos meses deixam de existir. Lançamentos já confirmados continuam no histórico.`,
      )
    ) {
      return
    }
    setRecurringTransactions((current) =>
      current.filter((item) => item.id !== id),
    )
    setToast('Recorrência encerrada. Os lançamentos anteriores foram mantidos.')
  }
  function updateRecurringAmount(id: string) {
    const recurring = recurringTransactions.find((item) => item.id === id)
    if (!recurring) return
    const answer = window.prompt(
      `Novo valor mensal de "${recurring.description}" (atual: ${currency(recurring.amount)}).\nOcorrências já confirmadas não mudam.`,
      String(recurring.amount).replace('.', ','),
    )
    if (answer === null) return
    const parsed = Math.round(Number(answer.replace(',', '.')) * 100) / 100
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setToast('Informe um valor válido maior que zero.')
      return
    }
    setRecurringTransactions((current) =>
      current.map((item) =>
        item.id === id ? { ...item, amount: parsed } : item,
      ),
    )
    setToast('Valor atualizado para as próximas ocorrências.')
  }

  function deleteGoal(id: string) {
    const goal = goals.find((item) => item.id === id)
    if (!goal) return
    const contributed =
      (goal.contributions ?? []).reduce(
        (sum, item) => sum + Math.round(item.amount * 100),
        0,
      ) / 100
    if (
      !window.confirm(
        `Excluir a meta "${goal.name}"? Os aportes registrados (${currency(contributed)}) voltam para o saldo disponível.`,
      )
    ) {
      return
    }
    setGoals((current) => current.filter((item) => item.id !== id))
    setToast('Meta excluída.')
  }

  function exportData() {
    const data = {
      exportedAt: new Date().toISOString(),
      app: 'Compasso',
      transactions,
      recurringTransactions,
      installmentDebts,
      goals,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `compasso-backup-${todayISO()}.json`
    link.click()
    URL.revokeObjectURL(url)
    setToast('Backup exportado.')
  }
  async function importData(file: File) {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isRecord(parsed)) throw new Error('Arquivo inválido')

      const importedTransactions = parsed.transactions
      const importedRecurring = parsed.recurringTransactions ?? []
      const importedDebts = parsed.installmentDebts ?? []
      const importedGoals = parsed.goals
      if (
        !Array.isArray(importedTransactions) ||
        !importedTransactions.every(isTransaction) ||
        !Array.isArray(importedRecurring) ||
        !importedRecurring.every(isRecurringTransaction) ||
        !Array.isArray(importedDebts) ||
        !importedDebts.every(isInstallmentDebt) ||
        !Array.isArray(importedGoals) ||
        !importedGoals.every(isGoal)
      ) {
        throw new Error('Arquivo inválido')
      }

      if (
        !window.confirm(
          'Importar este backup substitui todos os dados atuais. Deseja continuar?',
        )
      ) {
        return
      }

      setTransactions(
        normalizeFutureRecurringTransactions(importedTransactions, today),
      )
      setRecurringTransactions(importedRecurring)
      setInstallmentDebts(importedDebts)
      setGoals(importedGoals)
      setToast('Backup importado com sucesso.')
    } catch {
      setToast('Não foi possível importar. Verifique o arquivo JSON.')
    }
  }

  function openNewTransaction() {
    setEditingTransactionId(null)
    setTransactionModal(true)
  }

  function openNewGoal() {
    setEditingGoalId(null)
    setGoalModal(true)
  }

  const contributionGoal = goals.find((goal) => goal.id === goalContributionId)
  const transactionBeingEdited = transactions.find(
    (item) => item.id === editingTransactionId,
  )
  const goalBeingEdited = goals.find((goal) => goal.id === editingGoalId)
  const debtBeingEdited = installmentDebts.find(
    (debt) => debt.id === editingDebtId,
  )

  return (
    <div className='app-shell'>
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
      <main
        className={`main-area${activePage === 'assistant' ? ' main-area-assistant' : ''}`}
      >
        <PageHeader
          page={activePage}
          onMenu={() => setMobileOpen(true)}
          onAdd={openNewTransaction}
          onAddDebt={() => setDebtModal(true)}
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          pastMonths={pastMonths}
        />
        {activePage === 'overview' && (
          <OverviewPage
            transactions={transactions}
            recurringTransactions={recurringTransactions}
            installmentDebts={installmentDebts}
            goals={goals}
            selectedMonth={selectedMonth}
            income={income}
            expenses={expenses}
            pendingIncome={pendingIncome}
            pendingExpenses={pendingExpenses}
            goalContributions={selectedMonthGoalContributions}
            plannedIncome={plannedIncome}
            plannedExpenses={plannedExpenses}
            today={today}
            onGoGoals={() => setActivePage('goals')}
          />
        )}
        {(activePage === 'movements' || activePage === 'income') && (
          <MovementsPage
            key={activePage}
            transactions={transactions}
            recurringTransactions={recurringTransactions}
            today={today}
            selectedMonth={selectedMonth}
            flowType={activePage === 'income' ? 'Entrada' : 'Saída'}
            onDelete={deleteTransaction}
            onEdit={editTransaction}
            onConfirmOccurrence={confirmRecurringOccurrence}
            onUndoOccurrence={undoRecurringOccurrence}
            onSkipOccurrence={skipRecurringOccurrence}
            onRestoreOccurrence={restoreRecurringOccurrence}
            onDeleteRecurring={deleteRecurringTransaction}
            onEditRecurring={updateRecurringAmount}
          />
        )}
        {activePage === 'planning' && (
          <PlanningPage
            income={income}
            expenses={expenses}
            plannedIncome={plannedIncome}
            plannedExpenses={plannedExpenses}
            pendingIncome={pendingIncome}
            pendingExpenses={pendingExpenses}
            pendingRecurring={{
              income: selectedMonthRecurringPlan.income,
              expenses: selectedMonthRecurringPlan.expenses,
            }}
            installmentForecast={selectedMonthInstallmentForecast}
            goalContributions={selectedMonthGoalContributions}
            goals={goals}
            today={today}
            onGoGoals={() => setActivePage('goals')}
          />
        )}
        {activePage === 'debts' && (
          <InstallmentDebtsPage
            debts={installmentDebts}
            today={today}
            onRecordPayment={recordInstallmentPayment}
            onSettleEarly={settleInstallmentDebtEarly}
            onEdit={editInstallmentDebt}
            onDelete={deleteInstallmentDebt}
          />
        )}
        {activePage === 'goals' && (
          <GoalsPage
            goals={goals}
            onAddGoal={openNewGoal}
            onEditGoal={(id) => {
              setEditingGoalId(id)
              setGoalModal(true)
            }}
            onAddContribution={setGoalContributionId}
            onRemoveContribution={undoGoalContribution}
            onDeleteGoal={deleteGoal}
          />
        )}
        {activePage === 'simulator' && <SimulatorPage balance={currentMonthProjectedBalance} />}
        {activePage === 'assistant' && (
          <AssistantPage
            transactions={transactions}
            recurringTransactions={recurringTransactions}
            installmentDebts={installmentDebts}
            goals={goals}
            today={today}
          />
        )}
        {activePage === 'settings' && (
          <SettingsPage
            onExport={exportData}
            onImport={importData}
            theme={theme}
            onThemeChange={setTheme}
          />
        )}
        <footer className='main-footer'>
          <span>© 2026 Compasso</span>
          <span>Seu planejamento começa com um passo.</span>
        </footer>
      </main>
      {transactionModal && (
        <TransactionModal
          initialTransaction={transactionBeingEdited}
          fixedType={
            activePage === 'income'
              ? 'Entrada'
              : activePage === 'movements'
                ? 'Saída'
                : undefined
          }
          onClose={() => {
            setTransactionModal(false)
            setEditingTransactionId(null)
          }}
          onSave={saveTransaction}
        />
      )}
      {debtModal && (
        <InstallmentDebtModal
          initialDebt={debtBeingEdited}
          onClose={() => {
            setDebtModal(false)
            setEditingDebtId(null)
          }}
          onSave={saveInstallmentDebt}
        />
      )}
      {goalModal && (
        <GoalModal
          initialGoal={goalBeingEdited}
          onClose={() => {
            setGoalModal(false)
            setEditingGoalId(null)
          }}
          onSave={saveGoal}
        />
      )}
      {contributionGoal && (
        <GoalContributionModal
          goal={contributionGoal}
          onClose={() => setGoalContributionId(null)}
          onSave={(amount) => addGoalContribution(contributionGoal.id, amount)}
        />
      )}
      {toast && (
        <div className='toast-message' role='status'>
          {toast}
        </div>
      )}
    </div>
  )
}

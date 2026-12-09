import type {
  Goal,
  InstallmentDebt,
  RecurringTransaction,
  Transaction,
} from '../data/demoData'

export const currency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const chartColorsByTone: Record<string, string> = {
  green: '#23996A',
  blue: '#4E91CC',
  orange: '#E77372',
  purple: '#8E6AB4',
  yellow: '#F2C34B',
  pink: '#D46CA6',
  red: '#D95D5D',
  teal: '#43A9A1',
  gray: '#87958D',
}

export const dateBR = (value: string) => {
  if (!value) return '—'
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export const todayISO = () => {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

export const monthKey = (date: string) => date.slice(0, 7)

function getRecurringDay(recurring: RecurringTransaction) {
  return (
    recurring.dayOfMonth ??
    (recurring.flexibleDate ? 1 : Number(recurring.startDate.slice(-2)))
  )
}

export function dateForMonth(year: number, month: number, day: number) {
  const date = new Date(
    year,
    month - 1,
    Math.min(day, new Date(year, month, 0).getDate()),
  )
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function getRecurringDateForMonth(
  recurring: RecurringTransaction,
  month: string,
) {
  const [year, monthNumber] = month.split('-').map(Number)
  const day = getRecurringDay(recurring)
  const date = dateForMonth(year, monthNumber, day)
  return date >= recurring.startDate ? date : null
}

export function getInstallmentDueDate(debt: InstallmentDebt, offset = 0) {
  const [year, month] = debt.dueDate.split('-').map(Number)
  const monthIndex = year * 12 + month - 1 + offset
  return dateForMonth(
    Math.floor(monthIndex / 12),
    (monthIndex % 12) + 1,
    debt.dueDay,
  )
}

export function getInstallmentAmount(
  debt: Pick<InstallmentDebt, 'totalAmount' | 'installmentCount'>,
  installmentNumber: number,
) {
  const totalCents = Math.round(debt.totalAmount * 100)
  const baseCents = Math.round(totalCents / debt.installmentCount)
  const amountCents =
    installmentNumber === debt.installmentCount
      ? totalCents - baseCents * (debt.installmentCount - 1)
      : baseCents
  return amountCents / 100
}

export function getPaidDebtAmount(debt: InstallmentDebt) {
  return (
    Array.from({ length: debt.paidInstallments }, (_, index) =>
      Math.round(getInstallmentAmount(debt, index + 1) * 100),
    ).reduce((sum, amount) => sum + amount, 0) / 100
  )
}

export function getRemainingDebtAmount(debt: InstallmentDebt) {
  return (
    (Math.round(debt.totalAmount * 100) -
      Math.round(getPaidDebtAmount(debt) * 100)) /
    100
  )
}

export function getMonthlyDebtForecast(
  debts: InstallmentDebt[],
  month: string,
  today = '',
) {
  const includeOverdue = today !== '' && month === monthKey(today)
  const totalCents = debts.reduce((sum, debt) => {
    let debtCents = 0
    for (
      let installmentNumber = debt.paidInstallments + 1;
      installmentNumber <= debt.installmentCount;
      installmentNumber += 1
    ) {
      const offset = installmentNumber - debt.paidInstallments - 1
      const dueMonth = monthKey(getInstallmentDueDate(debt, offset))
      if (dueMonth === month || (includeOverdue && dueMonth < month)) {
        debtCents += Math.round(
          getInstallmentAmount(debt, installmentNumber) * 100,
        )
      }
    }
    return sum + debtCents
  }, 0)
  return totalCents / 100
}

export function getDueOccurrences(
  recurring: RecurringTransaction,
  throughDate: string,
): Transaction[] {
  const [startYear, startMonth] = recurring.startDate.split('-').map(Number)
  const startDay = getRecurringDay(recurring)
  const [endYear, endMonth] = throughDate.split('-').map(Number)
  const firstMonth = startYear * 12 + startMonth - 1
  const lastMonth = endYear * 12 + endMonth - 1
  const occurrences: Transaction[] = []

  for (let monthIndex = firstMonth; monthIndex <= lastMonth; monthIndex += 1) {
    const year = Math.floor(monthIndex / 12)
    const month = (monthIndex % 12) + 1
    const date = dateForMonth(year, month, startDay)
    if (date >= recurring.startDate && date <= throughDate) {
      occurrences.push({
        id: `${recurring.id}-${date}`,
        recurringId: recurring.id,
        recurringOccurrenceDate: date,
        description: recurring.description,
        category: recurring.category,
        date,
        type: recurring.type,
        amount: recurring.amount,
      })
    }
  }
  if (
    firstMonth === lastMonth + 1
  ) {
    const deferredDate = dateForMonth(endYear, endMonth, startDay)
    if (
      deferredDate < throughDate &&
      deferredDate < recurring.startDate
    ) {
      occurrences.push({
        id: `${recurring.id}-${deferredDate}`,
        recurringId: recurring.id,
        recurringOccurrenceDate: deferredDate,
        description: recurring.description,
        category: recurring.category,
        date: deferredDate,
        type: recurring.type,
        amount: recurring.amount,
      })
    }
  }
  return occurrences
}

export function getNextDueDate(
  recurring: RecurringTransaction,
  today: string,
  transactions: Transaction[] = [],
) {
  const [startYear, startMonth] = recurring.startDate.split('-').map(Number)
  const startDay = getRecurringDay(recurring)
  const [todayYear, todayMonth] = today.split('-').map(Number)
  const firstMonth = startYear * 12 + startMonth - 1
  const currentMonth = todayYear * 12 + todayMonth - 1
  const skippedDates = new Set(recurring.skippedDates ?? [])
  const recordedOccurrences = new Set(
    transactions
      .filter(
        (item) =>
          item.recurringId === recurring.id && item.status !== 'pending',
      )
      .map((item) => item.recurringOccurrenceDate ?? item.date),
  )

  for (let monthIndex = Math.max(firstMonth, currentMonth); ; monthIndex += 1) {
    const year = Math.floor(monthIndex / 12)
    const month = (monthIndex % 12) + 1
    const date = dateForMonth(year, month, startDay)
    if (
      date >= today &&
      date >= recurring.startDate &&
      !skippedDates.has(date) &&
      !recordedOccurrences.has(date)
    )
      return date
  }
}

export function getPendingRecurringOccurrences(
  recurringTransactions: RecurringTransaction[],
  transactions: Transaction[],
  throughDate: string,
  fromDate = '',
) {
  const recordedOccurrences = new Set(
    transactions
      .filter((item) => item.recurringId)
      .filter((item) => item.status !== 'pending')
      .map(
        (item) =>
          `${item.recurringId}:${item.recurringOccurrenceDate ?? item.date}`,
      ),
  )

  return recurringTransactions
    .flatMap((recurring) =>
      getDueOccurrences(recurring, throughDate).filter(
        (occurrence) =>
          occurrence.date >= fromDate &&
          !recordedOccurrences.has(
            `${recurring.id}:${occurrence.recurringOccurrenceDate}`,
          ) &&
          !recurring.skippedDates?.includes(
            occurrence.recurringOccurrenceDate ?? occurrence.date,
          ),
      ),
    )
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function getRecurringForecastForMonth(
  recurringTransactions: RecurringTransaction[],
  transactions: Transaction[],
  month: string,
  today: string,
) {
  const recordedOccurrences = new Set(
    transactions
      .filter((item) => item.recurringId)
      .filter((item) => item.status !== 'pending')
      .map(
        (item) =>
          `${item.recurringId}:${item.recurringOccurrenceDate ?? item.date}`,
      ),
  )

  return recurringTransactions.reduce(
    (forecast, recurring) => {
      const date = getRecurringDateForMonth(recurring, month)
      if (
        !date ||
        date < today ||
        recordedOccurrences.has(`${recurring.id}:${date}`) ||
        recurring.skippedDates?.includes(date)
      )
        return forecast

      return {
        income:
          forecast.income +
          (recurring.type === 'Entrada' ? recurring.amount : 0),
        expenses:
          forecast.expenses +
          (recurring.type === 'Saída' ? recurring.amount : 0),
        count: forecast.count + 1,
      }
    },
    { income: 0, expenses: 0, count: 0 },
  )
}

export function getRecurringPlanForMonth(
  recurringTransactions: RecurringTransaction[],
  transactions: Transaction[],
  month: string,
  today: string,
) {
  const recordedOccurrences = new Set(
    transactions
      .filter((item) => item.recurringId)
      .filter((item) => item.status !== 'pending')
      .map(
        (item) =>
          `${item.recurringId}:${item.recurringOccurrenceDate ?? item.date}`,
      ),
  )

  return recurringTransactions.reduce(
    (plan, recurring) => {
      const [year, monthNumber] = month.split('-').map(Number)
      const plannedDate = dateForMonth(
        year,
        monthNumber,
        getRecurringDay(recurring),
      )
      const [startYear, startMonth] = recurring.startDate
        .split('-')
        .map(Number)
      const startMonthIndex = startYear * 12 + startMonth - 1
      const selectedMonthIndex = year * 12 + monthNumber - 1
      const deferredStart =
        month === monthKey(today) &&
        startMonthIndex === selectedMonthIndex + 1 &&
        plannedDate < today
      const date =
        getRecurringDateForMonth(recurring, month) ??
        (deferredStart ? plannedDate : null)
      if (
        !date ||
        recordedOccurrences.has(`${recurring.id}:${date}`) ||
        recurring.skippedDates?.includes(date)
      )
        return plan

      return {
        income:
          plan.income +
          (recurring.type === 'Entrada' ? recurring.amount : 0),
        expenses:
          plan.expenses +
          (recurring.type === 'Saída' ? recurring.amount : 0),
        count: plan.count + 1,
      }
    },
    { income: 0, expenses: 0, count: 0 },
  )
}

export function getAccountBalanceAtDate(
  transactions: Transaction[],
  throughDate: string,
) {
  const balanceCents = transactions.reduce((balance, item) => {
    if (item.date > throughDate || item.status === 'pending') return balance
    const amountCents = Math.round(item.amount * 100)
    return balance + (item.type === 'Entrada' ? amountCents : -amountCents)
  }, 0)
  return balanceCents / 100
}

export function getGoalContributionsThroughDate(
  goals: Goal[],
  throughDate: string,
) {
  const totalCents = goals.reduce(
    (total, goal) =>
      total +
      (goal.contributions ?? [])
        .filter((contribution) => contribution.date <= throughDate)
        .reduce((sum, contribution) => sum + Math.round(contribution.amount * 100), 0),
    0,
  )
  return totalCents / 100
}

export function formatLongDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day))
}

export function readStored<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key)
    return stored ? (JSON.parse(stored) as T) : fallback
  } catch {
    return fallback
  }
}

export function readStoredRecords<T>(key: string, demoRecords: T[]): T[] {
  const records = readStored<T[]>(key, [])
  if (JSON.stringify(records) === JSON.stringify(demoRecords)) {
    localStorage.removeItem(key)
    return []
  }
  return records
}

export function compactCurrency(value: number) {
  const sign = value < 0 ? '−' : ''
  const amount = Math.abs(value)
  if (amount >= 1000000)
    return `${sign}R$ ${(amount / 1000000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  if (amount >= 1000)
    return `${sign}R$ ${(amount / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`
  return `${sign}R$ ${Math.round(amount)}`
}

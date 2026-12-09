import type {
  Goal,
  InstallmentDebt,
  RecurringTransaction,
  Transaction,
} from '../data/demoData'
import {
  getGoalContributionsThroughDate,
  getAccountBalanceAtDate,
  getMonthlyDebtForecast,
  getPendingRecurringOccurrences,
  getRecurringForecastForMonth,
} from '../utils/finance'

export type AssistantMessage = { role: 'assistant' | 'user'; content: string }

export type AssistantFinancialContext = {
  asOf: string
  currentMonth: {
    income: number
    expenses: number
    balance: number
    goalContributions: number
    fixedIncomeForecast: number
    fixedExpenseForecast: number
    installmentForecast: number
    projectedBalance: number
    accountBalance: number
    projectedAccountBalance: number
    pendingRecurringNet: number
  }
  lastThreeMonths: {
    month: string
    income: number
    expenses: number
    balance: number
    goalContributions: number
    expensesByCategory: { category: string; amount: number }[]
  }[]
  recentTransactions: Omit<Transaction, 'id' | 'recurringId'>[]
  recurringTransactions: Omit<RecurringTransaction, 'id'>[]
  installmentDebts: Pick<
    InstallmentDebt,
    | 'description'
    | 'totalAmount'
    | 'installmentCount'
    | 'paidInstallments'
    | 'dueDate'
    | 'dueDay'
  >[]
  goals: Pick<Goal, 'name' | 'current' | 'target' | 'deadline' | 'priority'>[]
}

export function createAssistantFinancialContext(
  transactions: Transaction[],
  recurringTransactions: RecurringTransaction[],
  installmentDebts: InstallmentDebt[],
  goals: Goal[],
  today: string,
): AssistantFinancialContext {
  const [year, month] = today.split('-').map(Number)
  const lastThreeMonths = Array.from({ length: 3 }, (_, index) => {
    const date = new Date(year, month - 1 - index, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const monthTransactions = transactions.filter(
      (item) =>
        item.date.startsWith(key) &&
        item.status !== 'pending' &&
        (key !== today.slice(0, 7) || item.date <= today),
    )
    const income = monthTransactions
      .filter((item) => item.type === 'Entrada')
      .reduce((sum, item) => sum + item.amount, 0)
    const expenses = monthTransactions
      .filter((item) => item.type === 'Saída')
      .reduce((sum, item) => sum + item.amount, 0)
    const goalContributions = goals.reduce(
      (sum, goal) =>
        sum +
        (goal.contributions ?? [])
          .filter((contribution) => contribution.date.startsWith(key))
          .reduce((goalSum, contribution) => goalSum + contribution.amount, 0),
      0,
    )
    const categoryTotals = new Map<string, number>()

    monthTransactions
      .filter((item) => item.type === 'Saída')
      .forEach((item) => categoryTotals.set(item.category, (categoryTotals.get(item.category) ?? 0) + item.amount))

    return {
      month: key,
      income,
      expenses,
      balance: income - expenses - goalContributions,
      goalContributions,
      expensesByCategory: [...categoryTotals]
        .map(([category, amount]) => ({ category, amount }))
        .sort((left, right) => right.amount - left.amount)
        .slice(0, 10),
    }
  })

  const recentTransactions = transactions
    .filter(
      (item) =>
        item.status !== 'pending' &&
        item.date.slice(0, 7) >=
          lastThreeMonths[lastThreeMonths.length - 1].month,
    )
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 80)
    .map(({ description, category, date, type, amount }) => ({ description, category, date, type, amount }))
  const currentMonth = lastThreeMonths[0]
  const fixedForecast = getRecurringForecastForMonth(
    recurringTransactions,
    transactions,
    today.slice(0, 7),
    today,
  )
  const installmentForecast = getMonthlyDebtForecast(
    installmentDebts,
    today.slice(0, 7),
  )
  const currentGoalContributions = currentMonth?.goalContributions ?? 0
  const accountBalance = getAccountBalanceAtDate(
    transactions,
    today,
  ) - getGoalContributionsThroughDate(goals, today)
  const pendingRecurringNet = getPendingRecurringOccurrences(
    recurringTransactions,
    transactions,
    today,
  )
    .filter((item) => item.date < today)
    .reduce(
      (total, item) =>
        total + (item.type === 'Entrada' ? item.amount : -item.amount),
      0,
    )
  const pendingCurrentMonthRecurring = getPendingRecurringOccurrences(
    recurringTransactions,
    transactions,
    today,
  )
    .filter(
      (item) =>
        item.date < today && item.date.slice(0, 7) === today.slice(0, 7),
    )
    .reduce(
      (totals, item) => ({
        income: totals.income + (item.type === 'Entrada' ? item.amount : 0),
        expenses: totals.expenses + (item.type === 'Saída' ? item.amount : 0),
      }),
      { income: 0, expenses: 0 },
    )
  const scheduledTransactionNet = transactions
    .filter(
      (item) =>
        item.status !== 'pending' &&
        item.date.slice(0, 7) === today.slice(0, 7) &&
        item.date > today,
    )
    .reduce(
      (total, item) =>
        total + (item.type === 'Entrada' ? item.amount : -item.amount),
      0,
    )

  return {
    asOf: today,
    currentMonth: {
      income: currentMonth?.income ?? 0,
      expenses: currentMonth?.expenses ?? 0,
      balance: currentMonth?.balance ?? 0,
      goalContributions: currentGoalContributions,
      fixedIncomeForecast: fixedForecast.income,
      fixedExpenseForecast: fixedForecast.expenses,
      installmentForecast,
      projectedBalance:
        (currentMonth?.income ?? 0) +
        fixedForecast.income -
        (currentMonth?.expenses ?? 0) -
        fixedForecast.expenses +
        pendingCurrentMonthRecurring.income -
        pendingCurrentMonthRecurring.expenses -
        installmentForecast -
        currentGoalContributions,
      accountBalance,
      projectedAccountBalance:
        accountBalance +
        fixedForecast.income -
        fixedForecast.expenses +
        pendingRecurringNet +
        scheduledTransactionNet -
        installmentForecast,
      pendingRecurringNet,
    },
    lastThreeMonths,
    recentTransactions,
    recurringTransactions: recurringTransactions.map(({ description, category, startDate, dayOfMonth, type, amount }) => ({
      description,
      category,
      startDate,
      dayOfMonth,
      type,
      amount,
    })),
    installmentDebts: installmentDebts.map(
      ({
        description,
        totalAmount,
        installmentCount,
        paidInstallments,
        dueDate,
        dueDay,
      }) => ({
        description,
        totalAmount,
        installmentCount,
        paidInstallments,
        dueDate,
        dueDay,
      }),
    ),
    goals: goals.map(({ name, current, target, deadline, priority }) => ({
      name,
      current,
      target,
      deadline,
      priority,
    })),
  }
}

export async function getAssistantReply(
  messages: AssistantMessage[],
  financialContext: AssistantFinancialContext,
): Promise<string> {
  const response = await fetch('/api/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, financialContext }),
  })
  const responseBody = await response.text()
  if (!responseBody.trim()) {
    throw new Error(`O servidor local respondeu sem conteúdo (HTTP ${response.status}). Encerre o servidor antigo e execute npm run dev para iniciar a API do assistente.`)
  }

  let result: { reply?: string; error?: string }
  try {
    result = JSON.parse(responseBody) as { reply?: string; error?: string }
  } catch {
    throw new Error(`O servidor local retornou uma resposta inválida (HTTP ${response.status}). Encerre o servidor antigo e execute npm run dev para iniciar a API do assistente.`)
  }

  if (!response.ok) {
    throw new Error(result.error || 'Não foi possível obter uma resposta da IA.')
  }
  if (!result.reply) {
    throw new Error('A IA retornou uma resposta vazia. Tente novamente.')
  }

  return result.reply
}

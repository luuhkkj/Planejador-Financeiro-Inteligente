import { useMemo, useState } from 'react'
import type {
  Goal,
  InstallmentDebt,
  RecurringTransaction,
  Transaction,
} from '../data/demoData'
import { categoryColors } from '../data/demoData'
import {
  DonutChart,
  GoalProgressRow,
  Icon,
  StatCard,
  TransactionTable,
  TrendChart,
} from '../components/Common'
import {
  chartColorsByTone,
  currency,
  getMonthlyDebtForecast,
  getRecurringPlanForMonth,
  monthKey,
} from '../utils/finance'

export function OverviewPage({
  transactions,
  recurringTransactions,
  installmentDebts,
  goals,
  income,
  expenses,
  pendingIncome,
  pendingExpenses,
  goalContributions,
  plannedIncome,
  plannedExpenses,
  today,
  selectedMonth,
  onGoGoals,
}: {
  transactions: Transaction[]
  recurringTransactions: RecurringTransaction[]
  installmentDebts: InstallmentDebt[]
  goals: Goal[]
  income: number
  expenses: number
  pendingIncome: number
  pendingExpenses: number
  goalContributions: number
  plannedIncome: number
  plannedExpenses: number
  today: string
  selectedMonth: string
  onGoGoals: () => void
}) {
  const [chartMonthCount, setChartMonthCount] = useState(5)
  const chartData = useMemo(() => {
    const [currentYear, currentMonth] = today.split('-').map(Number)
    const currentMonthIndex = currentYear * 12 + currentMonth - 1
    const months = Array.from({ length: chartMonthCount }, (_, index) => {
      const monthIndex = currentMonthIndex - chartMonthCount + index + 2
      const monthDate = new Date(
        Math.floor(monthIndex / 12),
        monthIndex % 12,
        1,
      )
      const year = monthDate.getFullYear()
      const month = String(monthDate.getMonth() + 1).padStart(2, '0')
      return {
        key: `${year}-${month}`,
        label: new Intl.DateTimeFormat('pt-BR', { month: 'short' })
          .format(monthDate)
          .replace('.', ''),
        balance: 0,
        hasTransactions: false,
        hasForecast: false,
      }
    })
    const totals = new Map(months.map((month) => [month.key, 0]))
    const activeMonths = new Set<string>()
    const forecastMonths = new Set<string>()
    transactions.forEach((item) => {
      if (item.status === 'pending') return
      const plannedDate = item.recurringId
        ? item.recurringOccurrenceDate ?? item.date
        : item.date
      const key = plannedDate.slice(0, 7)
      if (totals.has(key)) {
        totals.set(
          key,
          (totals.get(key) ?? 0) +
            (item.type === 'Entrada' ? item.amount : -item.amount),
        )
        activeMonths.add(key)
      }
    })
    months.forEach((month) => {
      const forecast = getRecurringPlanForMonth(
        recurringTransactions,
        transactions,
        month.key,
        today,
      )
      const installmentForecast = getMonthlyDebtForecast(
        installmentDebts,
        month.key,
        today,
      )
      if (forecast.count > 0 || installmentForecast > 0) {
        totals.set(
          month.key,
          (totals.get(month.key) ?? 0) +
            forecast.income -
            forecast.expenses -
            installmentForecast,
        )
        activeMonths.add(month.key)
        forecastMonths.add(month.key)
      }
    })
    return months.map((month) => ({
      ...month,
      balance: totals.get(month.key) ?? 0,
      hasTransactions: activeMonths.has(month.key),
      hasForecast: forecastMonths.has(month.key),
    }))
  }, [
    transactions,
    recurringTransactions,
    installmentDebts,
    chartMonthCount,
    today,
  ])
  const expenseCategories = useMemo(() => {
    const totals = new Map<string, number>()
    transactions
      .filter(
        (item) =>
            item.status !== 'pending' &&
            item.type === 'Saída' &&
            monthKey(item.date) === selectedMonth,
      )
      .forEach((item) => {
        totals.set(
          item.category,
          (totals.get(item.category) ?? 0) + item.amount,
        )
      })
    return [...totals.entries()]
      .map(([category, amount]) => ({
        category,
        amount,
        color: chartColorsByTone[categoryColors[category] ?? 'gray'],
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [transactions, selectedMonth])
  const categoriesTotal = expenseCategories.reduce(
    (sum, item) => sum + item.amount,
    0,
  )
  const recent = transactions
    .filter((item) => item.status !== 'pending')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5)
  const totalSaved = goals.reduce((sum, goal) => sum + goal.current, 0)
  return (
    <div className='page-content'>
      <section className='stats-grid'>
        <StatCard
          label='Resultado planejado'
          value={currency(plannedIncome - plannedExpenses)}
          icon='/icons/wallet.svg'
          tone='mint'
          helper='Rendas previstas − despesas previstas'
        />
        <StatCard
          label='Rendas previstas'
          value={currency(plannedIncome)}
          icon='/icons/arrow-up.svg'
          tone='green'
          helper={`${currency(income)} já recebidas`}
        />
        <StatCard
          label='Despesas previstas'
          value={currency(plannedExpenses)}
          icon='/icons/arrow-down.svg'
          tone='rose'
          helper={`${currency(expenses)} já pagas`}
        />
        <StatCard
          label='Economizado'
          value={currency(totalSaved)}
          icon='/icons/piggy-bank.svg'
          tone='soft'
          helper='Nas metas'
        />
      </section>
      <div className='planning-note overview-balance-note'>
        <Icon src='/icons/wallet.svg' />
        <p>
          O resultado planejado compara as rendas e despesas previstas para o
          mês; não representa o saldo bancário. Saldo realizado após pagamentos
          e aportes às metas:{' '}
          <strong>
            {currency(income - expenses - goalContributions)}
          </strong>
          . Neste mês:{' '}
          {currency(income)} recebidos, {currency(expenses)} pagos,{' '}
          {currency(pendingIncome)} a receber e {currency(pendingExpenses)} a
          pagar.
        </p>
      </div>

      <section className='overview-grid'>
        <article className='panel chart-panel'>
          <div className='panel-heading'>
            <div>
              <h2>Resultado mensal</h2>
              <p>
                Resultado planejado; pontos azuis indicam meses com rendas e
                despesas fixas previstas
              </p>
            </div>
            <label className='subtle-select'>
              <span className='sr-only'>Meses no gráfico</span>
              <select
                value={chartMonthCount}
                onChange={(event) =>
                  setChartMonthCount(Number(event.target.value))
                }
              >
                <option value={3}>3 meses</option>
                <option value={5}>5 meses</option>
                <option value={6}>6 meses</option>
                <option value={12}>12 meses</option>
              </select>
            </label>
          </div>
          <TrendChart data={chartData} />
        </article>
        <article className='panel distribution-panel'>
          <div className='panel-heading'>
            <div>
              <h2>Para onde vai seu dinheiro</h2>
              <p>Despesas registradas no mês selecionado</p>
            </div>
          </div>
          <div className='distribution-content'>
            <DonutChart items={expenseCategories} />
            {expenseCategories.length > 0 && (
              <div className='legend-list'>
                {expenseCategories.map((item) => (
                  <div key={item.category}>
                    <i
                      className='legend-dot'
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.category}</span>
                    <strong>
                      {Math.round((item.amount / categoriesTotal) * 100)}%
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </article>
      </section>

      <section className='bottom-grid'>
        <article className='panel goals-summary-panel'>
          <div className='panel-heading'>
            <div>
              <h2>Metas em andamento</h2>
              <p>Pequenos passos também são progresso.</p>
            </div>
            <button className='link-button' onClick={onGoGoals}>
              Ver todas <span>→</span>
            </button>
          </div>
          <div className='goal-summary-list'>
            {goals.length ? (
              goals
                .slice(0, 2)
                .map((goal) => (
                  <GoalProgressRow key={goal.id} goal={goal} compact />
                ))
            ) : (
              <div className='empty-state'>
                Crie uma meta para acompanhar seu progresso aqui.
              </div>
            )}
          </div>
        </article>
        <article className='panel insight-panel'>
          <div className='insight-icon'>
            <Icon src='/icons/sparkles.svg' />
          </div>
          <div>
            <span className='insight-kicker'>UM PASSO DE CADA VEZ</span>
            <h2>Seu dinheiro, suas escolhas.</h2>
            <p>
              Com o planejamento em dia, fica mais fácil entender o que cabe
              agora e o que pode esperar.
            </p>
            <button className='link-button' onClick={onGoGoals}>
              Acompanhar minhas metas <span>→</span>
            </button>
          </div>
        </article>
      </section>

      <section className='panel recent-panel'>
        <div className='panel-heading'>
          <div>
            <h2>Movimentações recentes</h2>
            <p>As últimas entradas e saídas registradas.</p>
          </div>
          <button
            className='link-button'
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent('compasso:navigate-movements'),
              )
            }
          >
            Ver movimentações <span>→</span>
          </button>
        </div>
        <TransactionTable items={recent} />
      </section>
    </div>
  )
}

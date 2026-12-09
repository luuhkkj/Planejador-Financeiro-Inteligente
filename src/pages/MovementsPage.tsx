import { useMemo, useState } from 'react'
import { IconCheck, IconEdit, IconTrash, IconX } from '@tabler/icons-react'
import type {
  RecurringTransaction,
  Transaction,
  TransactionType,
} from '../data/demoData'
import { CategoryPill, Icon, TransactionTable } from '../components/Common'
import {
  currency,
  dateBR,
  formatLongDate,
  getRecurringDateForMonth,
  getPendingRecurringOccurrences,
  getRecurringPlanForMonth,
  monthKey,
} from '../utils/finance'

export function MovementsPage({
  transactions,
  recurringTransactions,
  today,
  selectedMonth,
  flowType,
  onDelete,
  onEdit,
  onConfirmOccurrence,
  onUndoOccurrence,
  onSkipOccurrence,
  onRestoreOccurrence,
  onDeleteRecurring,
  onEditRecurring,
}: {
  transactions: Transaction[]
  recurringTransactions: RecurringTransaction[]
  today: string
  selectedMonth: string
  flowType: TransactionType
  onDelete: (id: string) => void
  onEdit: (id: string) => void
  onConfirmOccurrence: (recurringId: string, occurrenceDate: string) => void
  onUndoOccurrence: (recurringId: string, occurrenceDate: string) => void
  onSkipOccurrence: (recurringId: string, occurrenceDate: string) => void
  onRestoreOccurrence: (recurringId: string, occurrenceDate: string) => void
  onDeleteRecurring: (id: string) => void
  onEditRecurring: (id: string) => void
}) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Todas as categorias')
  const [period, setPeriod] = useState('Mês selecionado')
  const flowTransactions = transactions.filter(
    (item) => item.type === flowType && item.status !== 'pending',
  )
  const flowRecurringTransactions = recurringTransactions.filter(
    (item) => item.type === flowType,
  )
  const categories = [...new Set(flowTransactions.map((item) => item.category))]
  const [selectedYear, selectedMonthNumber] = selectedMonth.split('-').map(Number)
  const recentPeriodStart = new Date(selectedYear, selectedMonthNumber - 3, 1)
  const firstRecentMonth = `${recentPeriodStart.getFullYear()}-${String(recentPeriodStart.getMonth() + 1).padStart(2, '0')}`
  const filtered = useMemo(
    () =>
      flowTransactions
        .filter((item) => {
          const matchesSearch = `${item.description} ${item.category}`
            .toLowerCase()
            .includes(search.toLowerCase())
          const matchesCategory =
            category === 'Todas as categorias' || item.category === category
          const matchesPeriod =
            period === 'Todo o período' ||
            (period === 'Mês selecionado'
              ? monthKey(item.date) === selectedMonth
              : monthKey(item.date) >= firstRecentMonth &&
                monthKey(item.date) <= selectedMonth)
          return matchesSearch && matchesCategory && matchesPeriod
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [flowTransactions, search, category, period, selectedMonth, firstRecentMonth],
  )
  const currentMonthTransactions = flowTransactions.filter(
    (item) =>
      monthKey(item.date) === selectedMonth &&
      item.date <= today,
  )
  const actualTotal = currentMonthTransactions.reduce(
    (sum, item) => sum + item.amount,
    0,
  )
  const flowForecast = getRecurringPlanForMonth(
    flowRecurringTransactions,
    transactions,
    selectedMonth,
    today,
  )
  const completedRecurringForecast = transactions
    .filter(
      (item) =>
        item.recurringId &&
        flowRecurringTransactions.some(
          (recurring) => recurring.id === item.recurringId,
        ) &&
        item.status !== 'pending' &&
        monthKey(item.recurringOccurrenceDate ?? item.date) === selectedMonth,
    )
    .reduce((sum, item) => sum + item.amount, 0)
  const forecastTotal =
    (flowType === 'Entrada' ? flowForecast.income : flowForecast.expenses) +
    completedRecurringForecast
  const pendingOccurrences = getPendingRecurringOccurrences(
    flowRecurringTransactions,
    transactions,
    today,
  )
  function getSelectedOccurrenceDate(recurring: RecurringTransaction) {
    const plannedDate = getRecurringDateForMonth(recurring, selectedMonth)
    if (plannedDate) return plannedDate

    const recordedOccurrence = transactions.find((transaction) => {
      const occurrenceDate =
        transaction.recurringOccurrenceDate ?? transaction.date
      return (
        transaction.recurringId === recurring.id &&
        monthKey(occurrenceDate) === selectedMonth
      )
    })
    if (recordedOccurrence) {
      return (
        recordedOccurrence.recurringOccurrenceDate ?? recordedOccurrence.date
      )
    }

    return pendingOccurrences.find(
      (occurrence) =>
        occurrence.recurringId === recurring.id &&
        monthKey(
          occurrence.recurringOccurrenceDate ?? occurrence.date,
        ) === selectedMonth,
    )?.recurringOccurrenceDate
  }
  const monthOccurrences = flowRecurringTransactions.flatMap((recurring) => {
    const occurrenceDate = getSelectedOccurrenceDate(recurring)
    if (!occurrenceDate) return []

    const occurrenceTransaction = transactions.find(
      (transaction) =>
        transaction.recurringId === recurring.id &&
        transaction.status !== 'pending' &&
        (transaction.recurringOccurrenceDate ?? transaction.date) ===
          occurrenceDate,
    )
    const paidTransaction =
      occurrenceTransaction?.status === 'pending'
        ? undefined
        : occurrenceTransaction
    const skipped = recurring.skippedDates?.includes(occurrenceDate) ?? false

    return [
      {
        recurring,
        occurrenceDate,
        paidTransaction,
        skipped,
      },
    ]
  })
  const unpaidMonthOccurrences = monthOccurrences.filter(
    (item) => !item.paidTransaction && !item.skipped,
  )
  const confirmableMonthOccurrences = unpaidMonthOccurrences.filter(
    (item) => item.occurrenceDate <= today,
  )
  return (
    <div className='page-content'>
      <p className='today-date'>Hoje, {formatLongDate(today)}</p>
      <div className='movement-summary'>
        <div
          className={`movement-total ${flowType === 'Entrada' ? 'total-in' : 'total-out'}`}
        >
          <span className='movement-total-icon'>
            <Icon
              src={
                flowType === 'Entrada'
                  ? '/icons/arrow-up.svg'
                  : '/icons/arrow-down.svg'
              }
            />
          </span>
          <div>
            <span>
              {flowType === 'Entrada'
                ? 'Rendas registradas no mês'
                : 'Despesas registradas no mês'}
            </span>
            <strong>{currency(actualTotal)}</strong>
          </div>
        </div>
        <div
          className={`movement-total ${flowType === 'Entrada' ? 'total-in' : 'total-out'}`}
        >
          <span className='movement-total-icon'>
            <Icon
              src={
                flowType === 'Entrada'
                  ? '/icons/arrow-up.svg'
                  : '/icons/arrow-down.svg'
              }
            />
          </span>
          <div>
            <span>
              {flowType === 'Entrada'
                ? 'Rendas fixas previstas'
                : 'Despesas fixas previstas'}
            </span>
            <strong>{currency(forecastTotal)}</strong>
          </div>
        </div>
      </div>
      <section className='panel recurring-panel'>
        <div className='panel-heading'>
          <div>
            <h2>
              {flowType === 'Entrada'
                ? 'Receitas previstas a confirmar'
                : 'Despesas previstas a confirmar'}
            </h2>
            <p>
              Todas as ocorrências fixas do mês selecionado. Confirme após o
              valor ser {flowType === 'Entrada' ? 'recebido' : 'pago'}.
            </p>
          </div>
        </div>
        {monthOccurrences.length ? (
          <div className='recurring-list'>
            {[...monthOccurrences]
              .sort((a, b) => a.occurrenceDate.localeCompare(b.occurrenceDate))
              .map((monthOccurrence) => {
                const item = monthOccurrence.recurring
                const occurrenceDate = monthOccurrence.occurrenceDate
                const paidOccurrence = monthOccurrence.paidTransaction
                const isSkipped = monthOccurrence.skipped
                const recurrenceDay =
                  item.dayOfMonth ?? Number(item.startDate.slice(-2))
                const daysUntil = occurrenceDate
                  ? Math.round(
                      (new Date(`${occurrenceDate}T00:00:00`).getTime() -
                        new Date(`${today}T00:00:00`).getTime()) /
                        86400000,
                    )
                  : null
                const dueLabel = item.flexibleDate
                  ? 'Prevista neste mês'
                  : !occurrenceDate
                    ? 'Sem ocorrência neste mês'
                    : daysUntil === 0
                      ? `Hoje · ${dateBR(occurrenceDate)}`
                      : daysUntil === 1
                        ? `Amanhã · ${dateBR(occurrenceDate)}`
                        : daysUntil !== null && daysUntil > 1
                          ? `Em ${daysUntil} dias · ${dateBR(occurrenceDate)}`
                          : `Vencida · ${dateBR(occurrenceDate)}`
                return (
                  <div className='recurring-row' key={item.id}>
                    <div>
                      <strong>{item.description}</strong>
                      <span>
                        {item.type === 'Entrada'
                          ? 'Renda fixa'
                          : 'Despesa fixa'}{' '}
                        {item.flexibleDate
                          ? '· mensal, sem dia fixo'
                          : `· dia ${recurrenceDay}${recurrenceDay > 28 ? ' ou último dia do mês' : ''}`}
                      </span>
                    </div>
                    <CategoryPill category={item.category} />
                    <strong
                      className={
                        item.type === 'Entrada' ? 'amount-in' : 'amount-out'
                      }
                    >
                      {currency(item.amount)}
                    </strong>
                    <span className='recurring-due'>
                      <span className='recurring-due-label'>{dueLabel}</span>
                      {paidOccurrence && (
                        <span className='recurring-paid-status'>
                            <IconCheck size={12} />
                            {flowType === 'Entrada' ? 'Recebido' : 'Pago'}
                        </span>
                      )}
                      {!paidOccurrence && !isSkipped && (
                        <span className='recurring-pending-status'>
                          Pendente
                        </span>
                      )}
                      {isSkipped && !paidOccurrence && (
                        <span className='recurring-paid-status'>
                          Não ocorreu
                        </span>
                      )}
                    </span>
                    <div className='recurring-actions'>
                      {paidOccurrence ? (
                        <button
                          type='button'
                          className='text-action recurring-undo-action'
                          aria-label={`Desfazer marcação de ${flowType === 'Entrada' ? 'recebido' : 'pago'} de ${item.description}`}
                          onClick={() =>
                            onUndoOccurrence(
                              item.id,
                              paidOccurrence.recurringOccurrenceDate ??
                                paidOccurrence.date,
                            )
                          }
                        >
                          <IconX size={12} />
                          Desfazer
                        </button>
                      ) : occurrenceDate && !isSkipped ? (
                        <>
                          <button
                            className='text-action'
                            onClick={() =>
                              onConfirmOccurrence(item.id, occurrenceDate)
                            }
                          >
                            <IconCheck size={13} />
                            Marcar como{' '}
                            {item.type === 'Entrada' ? 'recebido' : 'pago'}
                          </button>
                          {occurrenceDate <= today && (
                            <button
                              className='text-action danger-action'
                              onClick={() =>
                                onSkipOccurrence(item.id, occurrenceDate)
                              }
                            >
                              <IconX size={13} />
                              Não ocorreu
                            </button>
                          )}
                        </>
                      ) : isSkipped ? (
                        <button
                          className='text-action'
                          onClick={() =>
                            onRestoreOccurrence(item.id, occurrenceDate)
                          }
                        >
                          <IconCheck size={13} />
                          Reativar
                        </button>
                      ) : null}
                      <button
                        className='text-action'
                        onClick={() => onEditRecurring(item.id)}
                      >
                        <IconEdit size={13} />
                        Editar valor
                      </button>
                      <button
                        className='text-action danger-action'
                        onClick={() => onDeleteRecurring(item.id)}
                      >
                        <IconTrash size={13} />
                        Encerrar
                      </button>
                    </div>
                  </div>
                )
              })}
          </div>
        ) : (
          <div className='empty-state'>
            Nenhuma {flowType === 'Entrada' ? 'renda' : 'despesa'} fixa prevista
            para este mês. Cadastre uma{' '}
            {flowType === 'Entrada' ? 'renda' : 'despesa'} como mensal para
            vê-la aqui.
          </div>
        )}
        {confirmableMonthOccurrences.length > 1 && (
          <div className='recurring-bulk-action'>
            <strong>
              {confirmableMonthOccurrences.length} previsões pendentes
            </strong>
            <button
              className='button button-primary'
              onClick={() =>
                confirmableMonthOccurrences.forEach((occurrence) =>
                  onConfirmOccurrence(
                    occurrence.recurring.id,
                    occurrence.occurrenceDate,
                  ),
                )
              }
            >
              <IconCheck size={13} />
              Marcar tudo como {flowType === 'Entrada' ? 'recebido' : 'pago'}
            </button>
          </div>
        )}
      </section>
      <section className='panel movements-panel'>
        <div className='filter-toolbar'>
          <label className='select-control'>
            <span className='sr-only'>Período</span>
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option>Mês selecionado</option>
              <option>Últimos 3 meses</option>
              <option>Todo o período</option>
            </select>
          </label>
          <label className='select-control'>
            <span className='sr-only'>Categoria</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>Todas as categorias</option>
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className='search-control'>
            <Icon src='/icons/search.svg' />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                flowType === 'Entrada' ? 'Buscar renda...' : 'Buscar despesa...'
              }
            />
          </label>
        </div>
        <div className='table-heading-row'>
          <div>
            <h2>
              {flowType === 'Entrada'
                ? 'Histórico de rendas'
                : 'Histórico de despesas'}
            </h2>
            <p>{filtered.length} registro(s) encontrado(s)</p>
          </div>
          <span className='table-caption'>Valores em reais (R$)</span>
        </div>
        <TransactionTable
          items={filtered}
          onDelete={onDelete}
          onEdit={onEdit}
        />
      </section>
    </div>
  )
}

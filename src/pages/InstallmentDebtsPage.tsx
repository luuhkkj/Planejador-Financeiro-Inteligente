import type { InstallmentDebt } from '../data/demoData'
import { Icon, ProgressBar, StatCard } from '../components/Common'
import {
  currency,
  dateBR,
  getInstallmentAmount,
  getInstallmentDueDate,
  getPaidDebtAmount,
  getRemainingDebtAmount,
} from '../utils/finance'

export function InstallmentDebtsPage({
  debts,
  today,
  onRecordPayment,
  onSettleEarly,
  onEdit,
  onDelete,
}: {
  debts: InstallmentDebt[]
  today: string
  onRecordPayment: (id: string) => void
  onSettleEarly: (id: string) => void
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}) {
  const remainingBalance = debts.reduce(
    (sum, debt) => sum + getRemainingDebtAmount(debt),
    0,
  )
  const activeDebts = debts.filter(
    (debt) => debt.paidInstallments < debt.installmentCount,
  )
  const pendingInstallments = activeDebts.reduce(
    (sum, debt) => sum + debt.installmentCount - debt.paidInstallments,
    0,
  )

  return (
    <div className='page-content'>
      <section className='debt-summary stats-grid'>
        <StatCard
          label='Saldo em aberto'
          value={currency(remainingBalance)}
          icon='/icons/wallet.svg'
          tone='rose'
        />
        <StatCard
          label='Parcelas restantes'
          value={String(pendingInstallments)}
          icon='/icons/calendar.svg'
          tone='mint'
        />
        <StatCard
          label='Parcelamentos ativos'
          value={String(activeDebts.length)}
          icon='/icons/credit-card.svg'
          tone='green'
        />
      </section>
      {debts.length ? (
        <section className='debt-card-grid'>
          {debts.map((debt) => {
            const remainingInstallments =
              debt.installmentCount - debt.paidInstallments
            const paidAmount = getPaidDebtAmount(debt)
            const remainingAmount = getRemainingDebtAmount(debt)
            const progress = Math.round(
              (debt.paidInstallments / debt.installmentCount) * 100,
            )
            const dueDate =
              remainingInstallments > 0 ? getInstallmentDueDate(debt) : null
            const isOverdue = dueDate !== null && dueDate < today
            const currentInstallment = getInstallmentAmount(
              debt,
              Math.min(debt.paidInstallments + 1, debt.installmentCount),
            )

            return (
              <article className='panel debt-card' key={debt.id}>
                <div className='debt-card-heading'>
                  <span className='debt-icon'>
                    <Icon src='/icons/credit-card.svg' />
                  </span>
                  <div>
                    <h2>{debt.description}</h2>
                    <p>
                      {dueDate
                        ? `Próximo vencimento: ${dateBR(dueDate)}`
                        : 'Parcelamento quitado'}
                    </p>
                  </div>
                  {remainingInstallments === 0 && (
                    <span className='debt-status debt-status-paid'>
                      Quitado
                    </span>
                  )}
                  {remainingInstallments > 0 && isOverdue && (
                    <span className='debt-status debt-status-overdue'>
                      Vencida
                    </span>
                  )}
                </div>
                <div className='debt-metrics'>
                  <div>
                    <span>Valor total</span>
                    <strong>{currency(debt.totalAmount)}</strong>
                  </div>
                  <div>
                    <span>Valor da parcela</span>
                    <strong>{currency(currentInstallment)}</strong>
                  </div>
                  <div>
                    <span>Quantidade</span>
                    <strong>{debt.installmentCount} parcelas</strong>
                  </div>
                  <div>
                    <span>Já pagas</span>
                    <strong>{debt.paidInstallments} parcelas</strong>
                  </div>
                </div>
                <div className='debt-progress'>
                  <div className='debt-progress-label'>
                    <strong>Progresso do pagamento</strong>
                    <span>{progress}%</span>
                  </div>
                  <div className='progress-track'>
                    <div
                      className='progress-fill progress-primary'
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className='debt-progress-amounts'>
                    <span>
                      Já pago<strong>{currency(paidAmount)}</strong>
                    </span>
                    <span>
                      Restante<strong>{currency(remainingAmount)}</strong>
                    </span>
                  </div>
                  {remainingInstallments > 0 && (
                    <p
                      className={`debt-remaining-note ${remainingInstallments <= 3 ? 'debt-near-finish' : ''}`}
                    >
                      {remainingInstallments <= 3 ? 'Está quase quitado! ' : ''}
                      Faltam {remainingInstallments}{' '}
                      {remainingInstallments === 1 ? 'parcela' : 'parcelas'} de{' '}
                      {currency(currentInstallment)}.
                    </p>
                  )}
                </div>
                <div className='debt-actions'>
                  <button
                    className='button button-outline'
                    onClick={() => onEdit(debt.id)}
                  >
                    Editar
                  </button>
                  {remainingInstallments > 0 && (
                    <>
                      <button
                        className='button button-primary'
                        onClick={() => onRecordPayment(debt.id)}
                      >
                        Registrar parcela paga
                      </button>
                      <button
                        className='button button-outline'
                        onClick={() => onSettleEarly(debt.id)}
                      >
                        Quitar saldo antecipadamente
                      </button>
                    </>
                  )}
                  <button
                    className='text-action danger-action'
                    onClick={() => onDelete(debt.id)}
                  >
                    Excluir
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      ) : (
        <section className='panel debt-empty-state'>
          <Icon src='/icons/credit-card.svg' />
          <h2>Nenhum parcelamento cadastrado</h2>
          <p>
            Adicione uma dívida para acompanhar o progresso e prever as parcelas
            no seu planejamento.
          </p>
        </section>
      )}
    </div>
  )
}

import type { Goal } from '../data/demoData'
import {
  GoalProgressRow,
  ProgressBar,
  StatCard,
  Icon,
} from '../components/Common'
import { currency } from '../utils/finance'

export function PlanningPage({
  income,
  expenses,
  plannedIncome,
  plannedExpenses,
  pendingIncome,
  pendingExpenses,
  installmentForecast,
  goalContributions,
  pendingRecurring,
  goals,
  onGoGoals,
}: {
  income: number
  expenses: number
  plannedIncome: number
  plannedExpenses: number
  pendingIncome: number
  pendingExpenses: number
  installmentForecast: number
  goalContributions: number
  pendingRecurring: { income: number; expenses: number }
  goals: Goal[]
  onGoGoals: () => void
}) {
  const plannedResult = plannedIncome - plannedExpenses
  const afterGoalContributions = plannedResult - goalContributions
  const allocations =
    afterGoalContributions > 0
      ? [
          {
            name: 'Objetivos',
            amount: Math.round(afterGoalContributions * 0.41),
            tone: 'primary' as const,
            description: 'Construindo suas próximas conquistas',
          },
          {
            name: 'Reserva',
            amount: Math.round(afterGoalContributions * 0.27),
            tone: 'light' as const,
            description: 'Mais tranquilidade para imprevistos',
          },
          {
            name: 'Dinheiro livre',
            amount:
              afterGoalContributions -
              Math.round(afterGoalContributions * 0.41) -
              Math.round(afterGoalContributions * 0.27),
            tone: 'deep' as const,
            description: 'Para aproveitar sem sair do plano',
          },
        ]
      : []
  return (
    <div className='page-content'>
      <section className='planning-summary stats-grid'>
        <StatCard
          label='Rendas previstas'
          value={currency(plannedIncome)}
          icon='/icons/wallet.svg'
          tone='mint'
        />
        <StatCard
          label='Despesas previstas'
          value={currency(plannedExpenses)}
          icon='/icons/arrow-down.svg'
          tone='rose'
        />
        <StatCard
          label='Resultado planejado'
          value={currency(plannedResult)}
          icon='/icons/piggy-bank.svg'
          tone='green'
        />
        <StatCard
          label='Após aportes às metas'
          value={currency(afterGoalContributions)}
          icon='/icons/arrow-up.svg'
          tone='soft'
          helper='Resultado planejado menos aportes registrados'
        />
      </section>
      <section className='planning-grid'>
        <article className='panel allocation-panel'>
          <div className='panel-heading'>
            <div>
              <h2>Distribuição sugerida</h2>
              <p>
                Uma sugestão baseada no resultado planejado após os aportes do mês.
              </p>
            </div>
            <span className='status-chip'>
              <span /> Plano-base
            </span>
          </div>
          <div className='allocation-total'>
            <span>Disponível após aportes às metas</span>
            <strong>{currency(afterGoalContributions)}</strong>
          </div>
          <div className='allocation-bars'>
            {allocations.length ? (
              allocations.map((item) => (
                <div className='allocation-item' key={item.name}>
                  <div className='allocation-meta'>
                    <div>
                      <strong>{item.name}</strong>
                      <span>{item.description}</span>
                    </div>
                    <strong>{currency(item.amount)}</strong>
                  </div>
                  <ProgressBar
                    value={(item.amount / afterGoalContributions) * 100}
                    tone={item.tone}
                  />
                </div>
              ))
            ) : (
              <div className='empty-state'>
                {afterGoalContributions < 0
                  ? 'O resultado após os aportes fica negativo. Revise as despesas e rendas antes de distribuir valores.'
                  : 'Não há saldo positivo para distribuir.'}
              </div>
            )}
          </div>
          <div className='planning-note'>
            <Icon src='/icons/sparkles.svg' />
            <p>
              A distribuição considera o resultado planejado após os aportes.
              Ajuste a sugestão conforme suas prioridades e sua realidade.
              Este valor não representa o saldo disponível na conta.
            </p>
          </div>
        </article>
        <article className='panel planning-breakdown'>
          <div className='panel-heading'>
            <div>
              <h2>Visão do mês</h2>
              <p>Como seu dinheiro está organizado.</p>
            </div>
          </div>
          <div className='breakdown-row'>
            <span>Rendas previstas no mês</span>
            <strong className='text-green'>{currency(plannedIncome)}</strong>
          </div>
          <div className='breakdown-row'>
            <span>Já recebidas</span>
            <strong className='text-green'>{currency(income)}</strong>
          </div>
          <div className='breakdown-row'>
            <span>Rendas ainda pendentes</span>
            <strong className='text-green'>
              {currency(pendingIncome)}
            </strong>
          </div>
          <div className='breakdown-row'>
            <span>Despesas previstas no mês</span>
            <strong className='text-rose'>− {currency(plannedExpenses)}</strong>
          </div>
          <div className='breakdown-row'>
            <span>Já pagas</span>
            <strong className='text-rose'>− {currency(expenses)}</strong>
          </div>
          <div className='breakdown-row'>
            <span>Despesas ainda pendentes</span>
            <strong className='text-rose'>
              − {currency(pendingExpenses)}
            </strong>
          </div>
          <div className='breakdown-row'>
            <span>Saldo realizado após pagamentos e aportes</span>
            <strong
              className={
                income - expenses - goalContributions >= 0
                  ? 'text-green'
                  : 'text-rose'
              }
            >
              {currency(income - expenses - goalContributions)}
            </strong>
          </div>
          {pendingRecurring.income + pendingRecurring.expenses > 0 && (
            <div className='breakdown-footnote'>
              Pendências de recorrências: {currency(pendingRecurring.income)} a
              receber e {currency(pendingRecurring.expenses)} a pagar.
            </div>
          )}
          {installmentForecast > 0 && (
            <div className='breakdown-footnote'>
              Parcelas ainda não pagas incluídas nas despesas previstas:{' '}
              {currency(installmentForecast)}.
            </div>
          )}
          <div className='breakdown-row'>
            <span>Aportes feitos às metas</span>
            <strong className='text-rose'>
              − {currency(goalContributions)}
            </strong>
          </div>
          <div className='breakdown-row'>
            <span>Resultado planejado (rendas − despesas)</span>
            <strong>{currency(plannedResult)}</strong>
          </div>
          <div className='breakdown-row breakdown-total'>
            <span>Após aportes feitos às metas</span>
            <strong>{currency(afterGoalContributions)}</strong>
          </div>
        </article>
      </section>
      <section className='panel planning-goals-panel'>
        <div className='panel-heading'>
          <div>
            <h2>Metas que fazem parte do seu plano</h2>
            <p>Continue no seu ritmo. Cada valor guardado conta.</p>
          </div>
          <button className='link-button' onClick={onGoGoals}>
            Gerenciar metas <span>→</span>
          </button>
        </div>
        <div className='planning-goal-list'>
          {goals.map((goal) => (
            <GoalProgressRow key={goal.id} goal={goal} />
          ))}
        </div>
      </section>
    </div>
  )
}

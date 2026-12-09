import type { Goal } from '../data/demoData'
import { Icon, ProgressBar } from '../components/Common'
import { currency, dateBR } from '../utils/finance'

export function GoalsPage({
  goals,
  onAddGoal,
  onEditGoal,
  onAddContribution,
  onRemoveContribution,
  onDeleteGoal,
}: {
  goals: Goal[]
  onAddGoal: () => void
  onEditGoal: (id: string) => void
  onAddContribution: (id: string) => void
  onRemoveContribution: (goalId: string, contributionId: string) => void
  onDeleteGoal: (id: string) => void
}) {
  const totalSaved = goals.reduce((sum, goal) => sum + goal.current, 0)
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0)
  const overall =
    totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0
  return (
    <div className='page-content'>
      <section className='goal-overview-card'>
        <div className='goal-overview-copy'>
          <span className='eyebrow eyebrow-light'>SEU PROGRESSO</span>
          <h2>Grandes planos começam com passos possíveis.</h2>
          <p>
            Você já juntou <strong>{currency(totalSaved)}</strong> para os seus
            objetivos.
          </p>
        </div>
        <div className='goal-overview-progress'>
          <div className='goal-overview-number'>{overall}%</div>
          <ProgressBar value={overall} tone='light' />
          <span>do valor total das metas</span>
        </div>
      </section>
      <div className='section-title-row'>
        <div>
          <h2>Todos os objetivos</h2>
          <p>Defina prioridades, acompanhe valores e revise seus prazos.</p>
        </div>
        <button className='button button-primary' onClick={onAddGoal}>
          <Icon src='/icons/plus.svg' /> Nova meta
        </button>
      </div>
      <section className='goals-card-grid'>
        {goals.map((goal) => {
          const progress = Math.min(
            100,
            Math.round((goal.current / goal.target) * 100),
          )
          const remaining = Math.max(goal.target - goal.current, 0)
          const contributions = [...(goal.contributions ?? [])]
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 2)
          return (
            <article className='panel goal-card' key={goal.id}>
              <div className='goal-card-top'>
                <span className='goal-large-icon'>
                  <Icon src={goal.icon} />
                </span>
                <div>
                  <span
                    className={`priority-pill priority-${goal.priority.toLowerCase()}`}
                  >
                    {goal.priority} prioridade
                  </span>
                  <button
                    className='text-action'
                    onClick={() => onEditGoal(goal.id)}
                  >
                    Editar
                  </button>
                  <button
                    className='text-action danger-action'
                    onClick={() => onDeleteGoal(goal.id)}
                  >
                    Excluir
                  </button>
                </div>
              </div>
              <h3>{goal.name}</h3>
              <p className='goal-deadline'>Prazo: {dateBR(goal.deadline)}</p>
              <div className='goal-card-values'>
                <strong>{currency(goal.current)}</strong>
                <span>de {currency(goal.target)}</span>
              </div>
              <ProgressBar value={progress} />
              <div className='goal-card-bottom'>
                <span>{progress}% concluído</span>
                <span>
                  Faltam {currency(Math.max(goal.target - goal.current, 0))}
                </span>
              </div>
              <div className='goal-contribution-footer'>
                <div className='goal-contribution-history'>
                  {contributions.length > 0 ? (
                    <>
                      <strong>Últimos aportes</strong>
                      {contributions.map((contribution) => (
                        <div
                          className='goal-contribution-entry'
                          key={contribution.id}
                        >
                          <span>
                            {dateBR(contribution.date)} ·{' '}
                            {currency(contribution.amount)}
                          </span>
                          <button
                            type='button'
                            className='text-action danger-action'
                            aria-label={`Desfazer aporte de ${currency(contribution.amount)} para ${goal.name}`}
                            onClick={() =>
                              onRemoveContribution(goal.id, contribution.id)
                            }
                          >
                            Desfazer
                          </button>
                        </div>
                      ))}
                    </>
                  ) : (
                    <span>Nenhum aporte registrado ainda.</span>
                  )}
                </div>
                <button
                  className='button button-outline goal-contribute-button'
                  disabled={remaining === 0}
                  onClick={() => onAddContribution(goal.id)}
                >
                  <Icon src='/icons/plus.svg' />{' '}
                  {remaining === 0 ? 'Meta alcançada' : 'Adicionar dinheiro'}
                </button>
              </div>
            </article>
          )
        })}
        <button className='new-goal-card' onClick={onAddGoal}>
          <span className='new-goal-plus'>+</span>
          <strong>Adicionar novo objetivo</strong>
          <span>Transforme mais um plano em meta.</span>
        </button>
      </section>
    </div>
  )
}

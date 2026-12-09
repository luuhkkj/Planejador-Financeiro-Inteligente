import { useState } from 'react'
import { Icon } from '../components/Common'
import { currency } from '../utils/finance'

export function SimulatorPage({ balance }: { balance: number }) {
  const [incomeChange, setIncomeChange] = useState(0)
  const [newExpense, setNewExpense] = useState(300)
  const [extraSavings, setExtraSavings] = useState(0)
  const [months, setMonths] = useState(8)
  const monthlyGoalContribution = extraSavings / months
  const simulatedBalance =
    balance + incomeChange - newExpense - monthlyGoalContribution
  const difference = simulatedBalance - balance
  const safeMax = Math.max(Math.abs(balance), Math.abs(simulatedBalance), 1)
  const barHeight = (value: number) =>
    Math.min(150, Math.max(8, (Math.abs(value) / safeMax) * 150))
  return (
    <div className='page-content'>
      <div className='simulator-banner'>
        <div className='banner-symbol'>
          <Icon src='/icons/sparkles.svg' />
        </div>
        <div>
          <strong>Um espaço para testar sem medo.</strong>
          <p>
            As alterações aqui são apenas simulações e não modificam suas
            movimentações reais.
          </p>
        </div>
      </div>
      <section className='simulator-grid'>
        <article className='panel simulator-controls'>
          <div className='panel-heading'>
            <div>
              <h2>Simular cenário</h2>
              <p>Altere os valores para ver o impacto.</p>
            </div>
          </div>
          <label className='field-label' htmlFor='income-change'>
            Variação da renda mensal
          </label>
          <div className='input-with-prefix'>
            <span>R$</span>
            <input
              id='income-change'
              type='number'
              value={incomeChange}
              onChange={(e) => setIncomeChange(Number(e.target.value))}
            />
          </div>
          <label className='field-label' htmlFor='new-expense'>
            Nova despesa
          </label>
          <div className='input-with-prefix'>
            <span>R$</span>
            <input
              id='new-expense'
              type='number'
              min='0'
              value={newExpense}
              onChange={(e) =>
                setNewExpense(Math.max(0, Number(e.target.value)))
              }
            />
          </div>
          <label className='field-label' htmlFor='extra-savings'>
            Valor total que deseja juntar (R$)
          </label>
          <div className='input-with-prefix'>
            <span>R$</span>
            <input
              id='extra-savings'
              type='number'
              min='0'
              value={extraSavings}
              onChange={(e) =>
                setExtraSavings(Math.max(0, Number(e.target.value)))
              }
            />
          </div>
          <label className='field-label' htmlFor='goal-months'>
            Prazo da meta
          </label>
          <select
            id='goal-months'
            className='full-select'
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
          >
            <option value={3}>3 meses</option>
            <option value={6}>6 meses</option>
            <option value={8}>8 meses</option>
            <option value={12}>12 meses</option>
            <option value={18}>18 meses</option>
          </select>
          <div className='simulator-hint'>
            Você pode experimentar diferentes combinações. O cenário atual
            permanece intacto.
          </div>
        </article>
        <article className='panel simulator-impact'>
          <div className='panel-heading'>
            <div>
              <h2>Impacto no planejamento</h2>
              <p>Comparação com sua previsão para o mês atual.</p>
            </div>
            <span className='live-chip'>
              <i /> Ao vivo
            </span>
          </div>
          <div className='impact-main'>
            <span>Saldo projetado ao fim do mês</span>
            <div className='impact-numbers'>
              <strong>{currency(balance)}</strong>
              <span>→</span>
              <strong
                className={
                  simulatedBalance < 0
                    ? 'text-rose'
                    : difference < 0
                      ? 'text-warning'
                      : 'text-green'
                }
              >
                {currency(simulatedBalance)}
              </strong>
            </div>
            <span
              className={`impact-change ${difference < 0 ? 'negative' : 'positive'}`}
            >
              {difference > 0 ? '+' : ''}
              {currency(difference)} em relação ao atual
            </span>
          </div>
          <div className='comparison-chart'>
            <div className='comparison-column'>
              <div
                className={`comparison-bar ${balance < 0 ? 'bar-negative' : 'bar-current'}`}
                style={{ height: `${barHeight(balance)}px` }}
              />
              <strong>{currency(balance)}</strong>
              <span>Atual</span>
            </div>
            <div className='comparison-arrow'>→</div>
            <div className='comparison-column'>
              <div
                className={`comparison-bar ${simulatedBalance < 0 ? 'bar-negative' : 'bar-simulated'}`}
                style={{ height: `${barHeight(simulatedBalance)}px` }}
              />
              <strong>{currency(simulatedBalance)}</strong>
              <span>Simulado</span>
            </div>
          </div>
          <div className='impact-footer'>
            <span>Prazo selecionado</span>
            <strong>{months} meses</strong>
            <span>
              Aporte mensal necessário para juntar {currency(extraSavings)}:
            </span>
            <strong>{currency(extraSavings / months)}</strong>
          </div>
        </article>
      </section>
      <section className='panel simulator-advice'>
        <div className='advice-icon'>
          <Icon src='/icons/sparkles.svg' />
        </div>
        <div>
          <span className='insight-kicker'>LEITURA DO CENÁRIO</span>
          <h3>
            {simulatedBalance < 0
              ? 'Atenção: este cenário deixa o saldo projetado negativo.'
              : simulatedBalance === 0
                ? 'Este cenário usa toda a margem disponível do mês.'
              : difference < 0
                ? 'Esse cenário reduz seu dinheiro livre.'
                : 'Esse cenário mantém um saldo positivo.'}
          </h3>
          <p>
            {simulatedBalance < 0
              ? 'Considere reduzir a nova despesa, rever o valor destinado à meta ou aumentar o prazo antes de assumir esse compromisso.'
              : simulatedBalance === 0
                ? 'Considere manter uma margem para despesas inesperadas antes de assumir esse compromisso.'
              : `Com os valores informados, sua margem estimada fica em ${currency(simulatedBalance)}. Compare esse resultado com suas despesas essenciais e metas prioritárias.`}
          </p>
        </div>
      </section>
    </div>
  )
}

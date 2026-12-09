import { useState } from 'react'
import type { FormEvent } from 'react'
import type {
  Goal,
  InstallmentDebt,
  Transaction,
  TransactionType,
} from '../data/demoData'
import { Icon, Modal } from './Common'
import { currency, dateForMonth, todayISO } from '../utils/finance'

function oneYearFromToday() {
  const [year, month, day] = todayISO().split('-').map(Number)
  return dateForMonth(year + 1, month, day)
}

export function GoalContributionModal({
  goal,
  onClose,
  onSave,
}: {
  goal: Goal
  onClose: () => void
  onSave: (amount: number) => void
}) {
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const remaining = Math.max(
    0,
    Math.round((goal.target - goal.current) * 100) / 100,
  )

  function submit(event: FormEvent) {
    event.preventDefault()
    const parsedAmount = Number(amount.replace(',', '.'))
    if (
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0 ||
      Math.round(parsedAmount * 100) > Math.round(remaining * 100)
    ) {
      setError(`Informe um valor entre R$ 0,01 e ${currency(remaining)}.`)
      return
    }
    setError('')
    onSave(Math.round(parsedAmount * 100) / 100)
  }

  return (
    <Modal
      title='Adicionar dinheiro à meta'
      description={`Registre um aporte para “${goal.name}”.`}
      onClose={onClose}
    >
      <form className='modal-form' onSubmit={submit}>
        <div className='goal-contribution-balance'>
          <span>Falta para alcançar a meta</span>
          <strong>{currency(remaining)}</strong>
        </div>
        <label className='field-label'>
          Valor do aporte (R$)
          <input
            autoFocus
            required
            type='number'
            min='0.01'
            step='0.01'
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder='0,00'
          />
        </label>
        <p className='goal-contribution-hint'>
          O aporte atualiza o progresso e reduz o saldo disponível do mês, sem
          ser tratado como despesa.
        </p>
        {error && (
          <p className='form-error' role='alert'>
            {error}
          </p>
        )}
        <div className='modal-actions'>
          <button
            type='button'
            className='button button-ghost'
            onClick={onClose}
          >
            Cancelar
          </button>
          <button type='submit' className='button button-primary'>
            Confirmar aporte
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function TransactionModal({
  onClose,
  onSave,
  initialTransaction,
  fixedType,
}: {
  onClose: () => void
  onSave: (
    item: Omit<Transaction, 'id' | 'recurringId' | 'recurringOccurrenceDate'>,
    repeatsMonthly: boolean,
    flexibleDate: boolean,
  ) => void
  initialTransaction?: Transaction
  fixedType?: TransactionType
}) {
  const [description, setDescription] = useState(
    initialTransaction?.description ?? '',
  )
  const incomeCategories = ['Renda', 'Renda extra', 'Outros']
  const expenseCategories = [
    'Moradia',
    'Alimentação',
    'Contas',
    'Serviços de assinatura',
    'Parcelamentos e Dívidas',
    'Transporte',
    'Educação',
    'Saúde',
    'Lazer',
    'Outros',
  ]
  const allCategories = [...incomeCategories, ...expenseCategories]
  const [category, setCategory] = useState(
    initialTransaction
      ? allCategories.includes(initialTransaction.category)
        ? initialTransaction.category
        : 'Outros'
      : fixedType === 'Entrada'
        ? 'Renda'
        : 'Moradia',
  )
  const baseCategories =
    initialTransaction?.type === 'Entrada' || fixedType === 'Entrada'
      ? incomeCategories
      : expenseCategories
  const initialCustomCategory =
    initialTransaction &&
    !baseCategories.includes(initialTransaction.category)
      ? initialTransaction.category
      : ''
  const [customCategory, setCustomCategory] = useState(initialCustomCategory)
  const [date, setDate] = useState(initialTransaction?.date ?? todayISO())
  const [type, setType] = useState<TransactionType>(
    fixedType ?? initialTransaction?.type ?? 'Saída',
  )
  const [amount, setAmount] = useState(
    initialTransaction?.amount.toString() ?? '',
  )
  const [repeatsMonthly, setRepeatsMonthly] = useState(false)
  const [hasRecurringDay, setHasRecurringDay] = useState(false)
  const categories = type === 'Entrada' ? incomeCategories : expenseCategories
  const categoryOptions = categories
  function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = Number(amount.replace(',', '.'))
    if (
      !description.trim() ||
      !date ||
      !Number.isFinite(parsed) ||
      parsed <= 0 ||
      (category === 'Outros' && !customCategory.trim())
    )
      return
    const savedCategory =
      category === 'Outros' ? customCategory.trim() : category
    const flexibleDate =
      repeatsMonthly && fixedType === 'Entrada' && !hasRecurringDay
    const scheduledDate = flexibleDate
      ? dateForMonth(
          Number(date.slice(0, 4)),
          Number(date.slice(5, 7)),
          1,
        )
      : date
    onSave(
      {
        description: description.trim(),
        category: savedCategory,
        date: scheduledDate,
        type,
        amount: parsed,
      },
      repeatsMonthly,
      flexibleDate,
    )
  }
  return (
    <Modal
      title={initialTransaction ? 'Editar movimentação' : 'Nova movimentação'}
      description={
        initialTransaction
          ? initialTransaction.recurringId
            ? 'Altere apenas este lançamento; a regra e as previsões dos próximos meses não mudam.'
            : 'Altere os dados desta movimentação.'
          : 'Registre uma entrada ou saída para atualizar seu planejamento.'
      }
      onClose={onClose}
    >
      <form className='modal-form' onSubmit={submit}>
        <label className='field-label'>
          {fixedType === 'Entrada' ? 'Fonte de renda / descrição' : 'Descrição'}
          <input
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              fixedType === 'Entrada'
                ? 'Ex.: Emprego 1, freelancer, 13º salário'
                : 'Ex.: Conta de luz'
            }
          />
        </label>
        <div className='form-two-cols'>
          {!fixedType && (
            <label className='field-label'>
              Tipo
              <select
                value={type}
                onChange={(e) => {
                  const nextType = e.target.value as TransactionType
                  setType(nextType)
                  setCategory(nextType === 'Entrada' ? 'Renda' : 'Moradia')
                  setCustomCategory('')
                }}
              >
                <option>Saída</option>
                <option>Entrada</option>
              </select>
            </label>
          )}
          <label className='field-label'>
            Categoria
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categoryOptions.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        </div>
        {category === 'Outros' && (
          <label className='field-label'>
            Especifique a categoria
            <input
              required
              value={customCategory}
              onChange={(event) => setCustomCategory(event.target.value)}
              placeholder='Ex.: Bolsa de estudos'
            />
          </label>
        )}
        <div className='form-two-cols'>
          <label className='field-label'>
            Valor (R$)
            <input
              required
              type='number'
              min='0.01'
              step='0.01'
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder='0,00'
            />
          </label>
          {!(repeatsMonthly && fixedType === 'Entrada' && !hasRecurringDay) && (
            <label className='field-label'>
              {repeatsMonthly ? 'Dia do recebimento/pagamento' : 'Data'}
              <input
                required
                type='date'
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
          )}
        </div>
        {!initialTransaction && (
          <label className='recurring-toggle'>
            <input
              type='checkbox'
              checked={repeatsMonthly}
              onChange={(event) => setRepeatsMonthly(event.target.checked)}
            />
            <span>
              <strong>Repetir todo mês</strong>
              <small>
                {repeatsMonthly && type === 'Entrada' && !hasRecurringDay
                  ? 'Cadastrar como renda fixa mensal, sem depender de um dia para entrar no planejamento.'
                  : `${type === 'Entrada' ? 'Cadastrar como renda fixa mensal' : 'Cadastrar como despesa fixa mensal'}${Number(date.slice(-2)) > 28 ? ' no mesmo dia (ou no último dia dos meses mais curtos).' : ' no mesmo dia.'}${repeatsMonthly ? ' A previsão só vira movimentação quando você confirmar o pagamento ou recebimento.' : ''}`}
              </small>
            </span>
          </label>
        )}
        {repeatsMonthly && fixedType === 'Entrada' && (
          <label className='recurring-toggle'>
            <input
              type='checkbox'
              checked={hasRecurringDay}
              onChange={(event) => setHasRecurringDay(event.target.checked)}
            />
            <span>
              <strong>Definir um dia previsto (opcional)</strong>
              <small>
                Sem um dia específico, a renda entra no planejamento do mês
                inteiro.
              </small>
            </span>
          </label>
        )}
        <div className='modal-actions'>
          <button
            type='button'
            className='button button-ghost'
            onClick={onClose}
          >
            Cancelar
          </button>
          <button type='submit' className='button button-primary'>
            {initialTransaction ? 'Salvar alterações' : 'Salvar movimentação'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function InstallmentDebtModal({
  onClose,
  onSave,
  initialDebt,
}: {
  onClose: () => void
  onSave: (debt: Omit<InstallmentDebt, 'id'>) => void
  initialDebt?: InstallmentDebt
}) {
  const [description, setDescription] = useState(initialDebt?.description ?? '')
  const [totalAmount, setTotalAmount] = useState(
    initialDebt?.totalAmount.toString() ?? '',
  )
  const [installmentCount, setInstallmentCount] = useState(
    initialDebt?.installmentCount.toString() ?? '1',
  )
  const [paidInstallments, setPaidInstallments] = useState(
    initialDebt?.paidInstallments.toString() ?? '0',
  )
  const [dueDate, setDueDate] = useState(
    initialDebt?.dueDate ?? todayISO(),
  )
  const [validationError, setValidationError] = useState('')
  const total = Number(totalAmount.replace(',', '.'))
  const count = Number(installmentCount)
  const paidCount = Number(paidInstallments)
  const installmentValue =
    Number.isFinite(total) && count > 0
      ? Math.round((total / count) * 100) / 100
      : 0

  function submit(event: FormEvent) {
    event.preventDefault()
    if (Math.round(total * 100) < count) {
      setValidationError(
        'O valor total precisa cobrir pelo menos R$ 0,01 por parcela.',
      )
      return
    }
    if (
      !description.trim() ||
      !Number.isFinite(total) ||
      total <= 0 ||
      !Number.isInteger(count) ||
      count < 1 ||
      !Number.isInteger(paidCount) ||
      paidCount < 0 ||
      paidCount > count ||
      !dueDate
    ) {
      setValidationError('Confira os valores informados e tente novamente.')
      return
    }
    setValidationError('')
    onSave({
      description: description.trim(),
      totalAmount: Math.round(total * 100) / 100,
      installmentCount: count,
      paidInstallments: paidCount,
      dueDate,
      dueDay: Number(dueDate.slice(-2)),
    })
  }

  return (
    <Modal
      title={initialDebt ? 'Editar parcelamento' : 'Novo parcelamento'}
      description={
        initialDebt
          ? 'Atualize os dados e a próxima parcela. Pagamentos já registrados no histórico não serão alterados.'
          : 'Cadastre os detalhes para acompanhar pagamentos e prever as parcelas futuras.'
      }
      onClose={onClose}
    >
      <form className='modal-form' onSubmit={submit}>
        <label className='field-label'>
          Descrição
          <input
            required
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder='Ex.: Celular'
          />
        </label>
        <div className='form-two-cols'>
          <label className='field-label'>
            Valor total (R$)
            <input
              required
              type='number'
              min='0.01'
              step='0.01'
              value={totalAmount}
              onChange={(event) => setTotalAmount(event.target.value)}
              placeholder='0,00'
            />
          </label>
          <label className='field-label'>
            Quantidade de parcelas
            <input
              required
              type='number'
              min='1'
              step='1'
              value={installmentCount}
              onChange={(event) => setInstallmentCount(event.target.value)}
            />
          </label>
        </div>
        <div className='form-two-cols'>
          <label className='field-label'>
            Parcelas já pagas
            <input
              required
              type='number'
              min='0'
              max={count}
              step='1'
              value={paidInstallments}
              onChange={(event) => setPaidInstallments(event.target.value)}
            />
          </label>
          <label className='field-label'>
            Vencimento da próxima parcela
            <input
              required
              type='date'
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </label>
        </div>
        {installmentValue > 0 && (
          <div className='debt-installment-preview'>
            <span>Valor aproximado de cada parcela</span>
            <strong>{currency(installmentValue)}</strong>
          </div>
        )}
        {validationError && (
          <p className='form-error' role='alert'>
            {validationError}
          </p>
        )}
        <div className='modal-actions'>
          <button
            type='button'
            className='button button-ghost'
            onClick={onClose}
          >
            Cancelar
          </button>
          <button type='submit' className='button button-primary'>
            {initialDebt ? 'Salvar alterações' : 'Salvar parcelamento'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function GoalModal({
  onClose,
  onSave,
  initialGoal,
}: {
  onClose: () => void
  onSave: (goal: Omit<Goal, 'id'>) => void
  initialGoal?: Goal
}) {
  const [name, setName] = useState(initialGoal?.name ?? '')
  const [target, setTarget] = useState(initialGoal?.target.toString() ?? '')
  const [current, setCurrent] = useState(initialGoal?.current.toString() ?? '0')
  const [error, setError] = useState('')
  const [deadline, setDeadline] = useState(
    initialGoal?.deadline ?? oneYearFromToday(),
  )
  const [priority, setPriority] = useState<Goal['priority']>(
    initialGoal?.priority ?? 'Média',
  )
  function submit(event: FormEvent) {
    event.preventDefault()
    const targetValue = Number(target)
    const currentValue = Number(current)

    if (!name.trim() || !(targetValue > 0) || currentValue < 0) {
      setError('Confira o nome e os valores informados.')
      return
    }
    if (currentValue > targetValue) {
      setError(
        initialGoal
          ? `O valor desejado não pode ser menor que o já guardado (${currency(currentValue)}).`
          : 'O valor já economizado não pode ser maior que o valor desejado.',
      )
      return
    }
    setError('')
    onSave({
      name: name.trim(),
      target: targetValue,
      current: currentValue,
      deadline,
      priority,
      icon: '/icons/goals.svg',
    })
  }
  return (
    <Modal
      title={initialGoal ? 'Editar meta' : 'Criar nova meta'}
      description={
        initialGoal
          ? 'Atualize os dados da meta. O histórico de aportes será mantido.'
          : 'Dê um nome ao seu objetivo e defina um valor para acompanhar sua evolução.'
      }
      onClose={onClose}
    >
      <form className='modal-form' onSubmit={submit}>
        <label className='field-label'>
          Nome do objetivo
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder='Ex.: Fazer uma viagem'
          />
        </label>
        <div className='form-two-cols'>
          <label className='field-label'>
            Valor desejado (R$)
            <input
              required
              type='number'
              min='1'
              step='0.01'
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder='5000'
            />
          </label>
          <label className='field-label'>
            Já economizado (R$)
            <input
              type='number'
              min='0'
              step='0.01'
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              disabled={Boolean(initialGoal)}
            />
            {initialGoal && (
              <small>O valor atual é controlado pelo histórico de aportes.</small>
            )}
          </label>
        </div>
        <div className='form-two-cols'>
          <label className='field-label'>
            Prazo
            <input
              required
              type='date'
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </label>
          <label className='field-label'>
            Prioridade
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Goal['priority'])}
            >
              <option>Alta</option>
              <option>Média</option>
              <option>Baixa</option>
            </select>
          </label>
        </div>
        {error && (
          <p className='form-error' role='alert'>
            {error}
          </p>
        )}
        <div className='modal-actions'>
          <button
            type='button'
            className='button button-ghost'
            onClick={onClose}
          >
            Cancelar
          </button>
          <button type='submit' className='button button-primary'>
            {initialGoal ? 'Salvar alterações' : 'Criar meta'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

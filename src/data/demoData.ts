export type TransactionType = 'Entrada' | 'Saída'

export type Transaction = {
  id: string
  description: string
  category: string
  date: string
  type: TransactionType
  amount: number
  recurringId?: string
  recurringOccurrenceDate?: string
  status?: 'pending' | 'completed'
  installmentDebtId?: string
  installmentNumber?: number
  installmentPaidCountBefore?: number
  installmentDueDateBefore?: string
}

export type RecurringTransaction = {
  id: string
  description: string
  category: string
  startDate: string
  dayOfMonth?: number
  flexibleDate?: boolean
  type: TransactionType
  amount: number
  skippedDates?: string[]
}

export type InstallmentDebt = {
  id: string
  description: string
  totalAmount: number
  installmentCount: number
  paidInstallments: number
  dueDate: string
  dueDay: number
}

export type Goal = {
  id: string
  name: string
  current: number
  target: number
  deadline: string
  priority: 'Alta' | 'Média' | 'Baixa'
  icon: string
  contributions?: GoalContribution[]
}

export type GoalContribution = {
  id: string
  amount: number
  date: string
}

export const legacyDemoTransactions: Transaction[] = [
  { id: '1', description: 'Salário', category: 'Renda', date: '2026-12-01', type: 'Entrada', amount: 4200 },
  { id: '2', description: 'Freelance', category: 'Renda extra', date: '2026-12-02', type: 'Entrada', amount: 600 },
  { id: '3', description: 'Aluguel', category: 'Moradia', date: '2026-12-02', type: 'Saída', amount: 1200 },
  { id: '4', description: 'Mercado', category: 'Alimentação', date: '2026-12-03', type: 'Saída', amount: 450 },
  { id: '5', description: 'Internet', category: 'Contas', date: '2026-12-03', type: 'Saída', amount: 99.9 },
  { id: '6', description: 'Transporte', category: 'Transporte', date: '2026-12-04', type: 'Saída', amount: 120 },
  { id: '7', description: 'Energia', category: 'Contas', date: '2026-12-05', type: 'Saída', amount: 180 },
  { id: '8', description: 'Curso', category: 'Educação', date: '2026-12-06', type: 'Saída', amount: 200 },
  { id: '9', description: 'Parcela do celular', category: 'Contas', date: '2026-12-08', type: 'Saída', amount: 100.1 },
]

export const legacyDemoGoals: Goal[] = [
  { id: 'g1', name: 'Reserva de emergência', current: 3250, target: 5000, deadline: '2027-06-30', priority: 'Alta', icon: '/icons/shield.svg' },
  { id: 'g2', name: 'Comprar computador', current: 1600, target: 5000, deadline: '2027-10-30', priority: 'Média', icon: '/icons/laptop.svg' },
  { id: 'g3', name: 'Tirar CNH', current: 900, target: 2000, deadline: '2027-12-31', priority: 'Baixa', icon: '/icons/car.svg' },
]

export const categoryColors: Record<string, string> = {
  Renda: 'green',
  Salário: 'green',
  Freelancer: 'green',
  '13º': 'green',
  'Renda extra': 'green',
  Moradia: 'blue',
  Alimentação: 'orange',
  Contas: 'purple',
  Transporte: 'yellow',
  Educação: 'pink',
  Saúde: 'red',
  Lazer: 'teal',
  'Serviços de assinatura': 'purple',
  'Parcelamentos e Dívidas': 'red',
  Outros: 'gray',
}

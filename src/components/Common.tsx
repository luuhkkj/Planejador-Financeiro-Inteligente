import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Goal, InstallmentDebt, Transaction } from '../data/demoData'
import { categoryColors } from '../data/demoData'
import type { Page } from '../types'
import {
  compactCurrency,
  currency,
  dateBR,
} from '../utils/finance'
import {
  IconHome,
  IconArrowsLeftRight,
  IconCalendar,
  IconTargetArrow,
  IconCalculator,
  IconSparkles,
  IconSettings,
  IconWallet,
  IconArrowUp,
  IconArrowDown,
  IconPigMoney,
  IconShieldCheck,
  IconDeviceLaptop,
  IconCar,
  IconPlus,
  IconSearch,
  IconFilter,
  IconDots,
  IconSend,
  IconUser,
  IconSun,
  IconMoon,
  IconBell,
  IconLock,
  IconUpload,
  IconDownload,
  IconMenu2,
  IconX,
  IconCreditCard,
  IconShoppingCart,
  IconReceipt,
  IconDevices,
  IconSchool,
  IconHeartbeat,
  IconGlassCocktail,
  IconEdit,
  IconTrash,
  IconCash,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconCurrentLocation,
} from '@tabler/icons-react'

type MonthlyBalance = {
  key: string
  label: string
  balance: number
  hasTransactions: boolean
  hasForecast: boolean
}

const navItems: { id: Page; label: string; icon: string }[] = [
  { id: 'overview', label: 'Visão geral', icon: '/icons/home.svg' },
  { id: 'income', label: 'Rendas', icon: '/icons/wallet.svg' },
  { id: 'movements', label: 'Movimentações', icon: '/icons/movements.svg' },
  { id: 'planning', label: 'Planejamento', icon: '/icons/planning.svg' },
  {
    id: 'debts',
    label: 'Parcelamentos e Dívidas',
    icon: '/icons/credit-card.svg',
  },
  { id: 'goals', label: 'Metas', icon: '/icons/goals.svg' },
  { id: 'simulator', label: 'Simulador', icon: '/icons/simulator.svg' },
  { id: 'assistant', label: 'Assistente IA', icon: '/icons/assistant.svg' },
  { id: 'settings', label: 'Configurações', icon: '/icons/settings.svg' },
]

const pageTitles: Record<Page, { title: string; subtitle: string }> = {
  overview: {
    title: 'Visão geral',
    subtitle: 'Veja como está sua vida financeira neste mês.',
  },
  movements: {
    title: 'Movimentações',
    subtitle: 'Registre e acompanhe suas despesas.',
  },
  income: {
    title: 'Rendas',
    subtitle: 'Acompanhe suas fontes de renda e entradas extras.',
  },
  planning: {
    title: 'Seu planejamento',
    subtitle: 'Um caminho possível para alcançar seus objetivos.',
  },
  debts: {
    title: 'Parcelamentos e Dívidas',
    subtitle: 'Acompanhe seus pagamentos e planeje as próximas parcelas.',
  },
  goals: {
    title: 'Suas metas',
    subtitle: 'Acompanhe cada conquista no seu ritmo.',
  },
  simulator: {
    title: 'Simulador financeiro',
    subtitle: 'Teste possibilidades sem alterar seus dados reais.',
  },
  assistant: {
    title: 'Assistente financeiro',
    subtitle: 'Converse sobre seus planos e tire dúvidas.',
  },
  settings: {
    title: 'Configurações',
    subtitle: 'Personalize sua experiência e gerencie seus dados.',
  },
}

const iconMap = {
  home: IconHome,
  movements: IconArrowsLeftRight,
  planning: IconCalendar,
  goals: IconTargetArrow,
  simulator: IconCalculator,
  assistant: IconSparkles,
  settings: IconSettings,
  'credit-card': IconCreditCard,
  wallet: IconWallet,
  'arrow-up': IconArrowUp,
  'arrow-down': IconArrowDown,
  'piggy-bank': IconPigMoney,
  shield: IconShieldCheck,
  laptop: IconDeviceLaptop,
  car: IconCar,
  calendar: IconCalendar,
  plus: IconPlus,
  search: IconSearch,
  filter: IconFilter,
  more: IconDots,
  send: IconSend,
  sparkles: IconSparkles,
  user: IconUser,
  sun: IconSun,
  moon: IconMoon,
  bell: IconBell,
  lock: IconLock,
  upload: IconUpload,
  download: IconDownload,
  menu: IconMenu2,
  close: IconX,
}

export function Icon({
  src,
  className = '',
}: {
  src: string
  className?: string
}) {
  const iconName = src.split('/').pop()?.replace('.svg', '') ?? ''
  const IconComponent = iconMap[iconName as keyof typeof iconMap] ?? IconDots

  return (
    <span className={`icon-slot ${className}`} aria-hidden='true'>
      <IconComponent size='100%' stroke={1.8} />
    </span>
  )
}

function Brand() {
  return (
    <div className='brand-lockup'>
      <span className='brand-leaf' aria-hidden='true' />
      <span>Compasso</span>
    </div>
  )
}

export function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onClose,
}: {
  activePage: Page
  onNavigate: (page: Page) => void
  mobileOpen: boolean
  onClose: () => void
}) {
  return (
    <>
      {mobileOpen && (
        <button
          className='mobile-scrim'
          aria-label='Fechar menu'
          onClick={onClose}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className='sidebar-top'>
          <Brand />
          <button
            className='icon-button sidebar-close'
            aria-label='Fechar menu'
            onClick={onClose}
          >
            <Icon src='/icons/close.svg' />
          </button>
        </div>
        <nav className='primary-nav' aria-label='Navegação principal'>
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => {
                onNavigate(item.id)
                onClose()
              }}
            >
              <Icon src={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className='sidebar-bottom'>
          <div className='sidebar-prompt'>
            <span className='mini-leaf' aria-hidden='true' />
            <p>Organize o seu ritmo e planeje seu futuro.</p>
          </div>
          <div className='sidebar-version'>
            COMPASSO <span>•</span> VERSÃO 1.0
          </div>
        </div>
      </aside>
    </>
  )
}

export function PageHeader({
  page,
  onMenu,
  onAdd,
  onAddDebt,
  selectedMonth,
  onMonthChange,
  pastMonths,
}: {
  page: Page
  onMenu: () => void
  onAdd: () => void
  onAddDebt: () => void
  selectedMonth: string
  onMonthChange: (month: string) => void
  pastMonths: string[]
}) {
  const [currentTime, setCurrentTime] = useState(() => new Date())
  useEffect(() => {
    const interval = window.setInterval(() => setCurrentTime(new Date()), 60000)
    return () => window.clearInterval(interval)
  }, [])
  const titles = pageTitles[page]
  const hour = currentTime.getHours()
  const greeting =
    hour >= 5 && hour < 12
      ? 'Bom dia!'
      : hour >= 12 && hour < 18
        ? 'Boa tarde!'
        : 'Boa noite!'
    const windowMonths = Array.from({ length: 4 }, (_, index) => {
    const date = new Date()
    date.setDate(1)
    date.setMonth(date.getMonth() + index)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  })
  const currentMonth = windowMonths[0]
  const allMonths = Array.from(
    new Set([...pastMonths, ...windowMonths, selectedMonth]),
  ).sort()
  const selectedIndex = allMonths.indexOf(selectedMonth)
  const mainMonths = allMonths.filter(
    (value) => value >= currentMonth || value === selectedMonth,
  )
  const previousMonths = allMonths
    .filter((value) => value < currentMonth)
    .reverse()
  const formatMonth = (value: string) => {
    const [year, monthNumber] = value.split('-').map(Number)
    return new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(year, monthNumber - 1, 1))
  }
  const [selectedYear, selectedMonthNumber] = selectedMonth.split('-').map(Number)
  const selectedMonthLabel = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(selectedYear, selectedMonthNumber - 1, 1))
  return (
    <header className='page-header'>
      <div className='header-title-wrap'>
        <button
          className='icon-button menu-trigger'
          onClick={onMenu}
          aria-label='Abrir menu'
        >
          <Icon src='/icons/menu.svg' />
        </button>
        <div>
          <div className='eyebrow'>SEU ESPAÇO FINANCEIRO</div>
          <h1>{page === 'overview' ? greeting : titles.title}</h1>
          <p>
            {page === 'overview'
              ? `Veja como está sua vida financeira em ${selectedMonthLabel}.`
              : titles.subtitle}
          </p>
        </div>
      </div>
      <div className='header-actions'>
        {(page === 'overview' ||
          page === 'movements' ||
          page === 'income' ||
          page === 'planning') && (
                    <>
            <button
              type='button'
              className='icon-button'
              aria-label='Mês anterior'
              disabled={selectedIndex <= 0}
              onClick={() => onMonthChange(allMonths[selectedIndex - 1])}
            >
              <IconChevronLeft size={16} />
            </button>
            <label className='month-select'>
              <Icon src='/icons/calendar.svg' />
              <select
                value={selectedMonth}
                onChange={(event) => onMonthChange(event.target.value)}
                aria-label='Selecionar mês'
              >
                {mainMonths.map((value) => (
                  <option key={value} value={value}>
                    {formatMonth(value)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type='button'
              className='icon-button'
              aria-label='Próximo mês'
              disabled={selectedIndex >= allMonths.length - 1}
              onClick={() => onMonthChange(allMonths[selectedIndex + 1])}
            >
              <IconChevronRight size={16} />
            </button>
            {previousMonths.length > 0 && (
              <label className='month-select'>
                <select
                  value=''
                  onChange={(event) => onMonthChange(event.target.value)}
                  aria-label='Meses anteriores'
                >
                  <option value='' disabled>
                    Meses anteriores…
                  </option>
                  {previousMonths.map((value) => (
                    <option key={value} value={value}>
                      {formatMonth(value)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {selectedMonth !== currentMonth && (
              <button
                type='button'
                className='icon-button'
                title='Voltar ao mês atual'
                aria-label='Voltar ao mês atual'
                onClick={() => onMonthChange(currentMonth)}
              >
                <IconCurrentLocation size={16} />
              </button>
            )}
          </>
        )}
        {(page === 'movements' || page === 'income') && (
          <button className='button button-primary' onClick={onAdd}>
            <Icon src='/icons/plus.svg' />{' '}
            {page === 'income' ? 'Nova renda' : 'Nova despesa'}
          </button>
        )}
        {page === 'debts' && (
          <button className='button button-primary' onClick={onAddDebt}>
            <Icon src='/icons/plus.svg' /> Novo parcelamento
          </button>
        )}
        <button
          className='icon-button settings-shortcut'
          onClick={() =>
            window.dispatchEvent(new CustomEvent('compasso:navigate-settings'))
          }
          title='Configurações'
          aria-label='Abrir configurações'
        >
          <Icon src='/icons/settings.svg' />
        </button>
      </div>
    </header>
  )
}

export function StatCard({
  label,
  value,
  icon,
  tone,
  helper,
}: {
  label: string
  value: string
  icon: string
  tone: 'mint' | 'green' | 'rose' | 'soft'
  helper?: string
}) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <div className='stat-card-top'>
        <span className='stat-icon'>
          <Icon src={icon} />
        </span>
        {helper && <span className='stat-helper'>{helper}</span>}
      </div>
      <span className='stat-label'>{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

export function ProgressBar({
  value,
  tone = 'primary',
}: {
  value: number
  tone?: 'primary' | 'light' | 'deep' | 'gold'
}) {
  const width = Math.max(0, Math.min(100, value))
  return (
    <div className='progress-track'>
      <div
        className={`progress-fill progress-${tone}`}
        style={{ width: `${width}%` }}
      />
    </div>
  )
}

export function TrendChart({ data }: { data: MonthlyBalance[] }) {
  if (!data.some((month) => month.hasTransactions)) {
    return (
      <div className='chart-empty-state'>
        Registre movimentações para visualizar sua evolução financeira.
      </div>
    )
  }

  let minimum = Math.min(0, ...data.map((month) => month.balance))
  let maximum = Math.max(0, ...data.map((month) => month.balance))
  if (minimum === maximum) {
    minimum = -1
    maximum = 1
  }
  const range = maximum - minimum
  const yFor = (value: number) => 132 - ((value - minimum) / range) * 112
  const xFor = (index: number) =>
    data.length === 1 ? 152 : 12 + index * (280 / (data.length - 1))
  const points = data
    .map((month, index) => `${xFor(index)},${yFor(month.balance)}`)
    .join(' ')
  const baseline = yFor(0)
  const ticks = [0, 1, 2, 3, 4].map((index) => maximum - (range * index) / 4)

  return (
    <div className='trend-chart'>
      <div className='chart-y-labels'>
        {ticks.map((tick, index) => (
          <span key={index}>{compactCurrency(tick)}</span>
        ))}
      </div>
      <div className='chart-main'>
        <svg
          viewBox='0 0 304 142'
          preserveAspectRatio='none'
          role='img'
          aria-label='Resultado mensal registrado e previsto'
        >
          <defs>
            <linearGradient id='trendFill' x1='0' x2='0' y1='0' y2='1'>
              <stop offset='0%' stopColor='#37A879' stopOpacity='.22' />
              <stop offset='100%' stopColor='#37A879' stopOpacity='0' />
            </linearGradient>
          </defs>
          {[20, 48, 76, 104, 132].map((y) => (
            <line
              key={y}
              x1='0'
              x2='304'
              y1={y}
              y2={y}
              className='chart-gridline'
            />
          ))}
          <polygon
            points={`${xFor(0)},${baseline} ${points} ${xFor(data.length - 1)},${baseline}`}
            fill='url(#trendFill)'
          />
          <polyline
            points={points}
            fill='none'
            stroke='#23996A'
            strokeWidth='2.7'
            strokeLinecap='round'
            strokeLinejoin='round'
          />
          {data.map((month, index) => (
            <circle
              key={month.key}
              cx={xFor(index)}
              cy={yFor(month.balance)}
              r='4.3'
              fill={month.hasForecast ? '#4E91CC' : '#23996A'}
            >
              <title>{`${month.label}: ${currency(month.balance)} de resultado ${month.hasForecast ? 'previsto' : 'registrado'}`}</title>
            </circle>
          ))}
        </svg>
        <div className='chart-x-labels'>
          {data.map((month) => (
            <span key={month.key}>{month.label}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

export function DonutChart({
  items,
}: {
  items: { category: string; amount: number; color: string }[]
}) {
  const total = items.reduce((sum, item) => sum + item.amount, 0)
  if (total === 0) {
    return (
      <div className='chart-empty-state'>
        Registre despesas para ver a distribuição por categoria.
      </div>
    )
  }

  let position = 0
  const slices = items.map((item) => {
    const start = position
    position += (item.amount / total) * 100
    return `${item.color} ${start}% ${position}%`
  })

  return (
    <div
      className='donut-chart'
      style={{ background: `conic-gradient(${slices.join(', ')})` }}
      role='img'
      aria-label={`Distribuição das despesas: ${items.map((item) => `${item.category} ${Math.round((item.amount / total) * 100)}%`).join(', ')}`}
    />
  )
}

function getCategoryIcon(category: string): ReactNode {
  const categoryIcons: Record<string, ReactNode> = {
    Renda: <IconWallet size={12} />,
    'Renda extra': <IconCash size={12} />,
    Moradia: <IconHome size={12} />,
    Alimentação: <IconShoppingCart size={12} />,
    Contas: <IconReceipt size={12} />,
    'Serviços de assinatura': <IconDevices size={12} />,
    'Parcelamentos e Dívidas': <IconCreditCard size={12} />,
    Transporte: <IconCar size={12} />,
    Educação: <IconSchool size={12} />,
    Saúde: <IconHeartbeat size={12} />,
    Lazer: <IconGlassCocktail size={12} />,
  }
  return categoryIcons[category] ?? <IconDots size={12} />
}

export function CategoryPill({ category }: { category: string }) {
  const tone = categoryColors[category] ?? 'gray'
  return (
    <span className={`category-pill pill-${tone}`}>
      {getCategoryIcon(category)}
      {category}
    </span>
  )
}

export function TransactionTable({
  items,
  onDelete,
  onEdit,
}: {
  items: Transaction[]
  onDelete?: (id: string) => void
  onEdit?: (id: string) => void
}) {
  if (!items.length)
    return <div className='empty-state'>Nenhuma movimentação encontrada.</div>
  return (
    <div className='table-scroll'>
      <table className='data-table'>
        <thead>
          <tr>
            <th>Descrição</th>
            <th>Categoria</th>
            <th>Data</th>
            <th>Tipo</th>
            <th className='align-right'>Valor</th>
            {(onDelete || onEdit) && <th aria-label='Ações' />}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <span className='transaction-name'>
                  <span
                    className={`transaction-category-icon ${item.type === 'Entrada' ? 'mark-in' : 'mark-out'}`}
                  >
                    {getCategoryIcon(item.category)}
                  </span>
                  {item.description}
                </span>
              </td>
              <td>
                <CategoryPill category={item.category} />
              </td>
              <td className='date-cell'>{dateBR(item.date)}</td>
              <td>
                <span
                  className={`type-pill ${item.type === 'Entrada' ? 'type-in' : 'type-out'}`}
                >
                  {item.type}
                </span>
              </td>
              <td
                className={`align-right amount-cell ${item.type === 'Entrada' ? 'amount-in' : 'amount-out'}`}
              >
                {item.type === 'Entrada' ? '+' : '−'} {currency(item.amount)}
              </td>
              {(onDelete || onEdit) && (
                <td>
                  {onEdit && (
                    <button
                      className='text-action'
                      onClick={() => onEdit(item.id)}
                    >
                      <IconEdit size={13} />
                      Editar
                    </button>
                  )}
                  {onDelete && (
                    <button
                      className='text-action danger-action'
                      onClick={() => onDelete(item.id)}
                    >
                      <IconTrash size={13} />
                      Excluir
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function GoalProgressRow({
  goal,
  compact = false,
}: {
  goal: Goal
  compact?: boolean
}) {
  const progress = Math.min(100, Math.round((goal.current / goal.target) * 100))
  return (
    <div className={`goal-progress-row ${compact ? 'goal-row-compact' : ''}`}>
      <div className='goal-row-icon'>
        <Icon src={goal.icon} />
      </div>
      <div className='goal-row-info'>
        <div className='goal-row-heading'>
          <strong>{goal.name}</strong>
          <span>{progress}%</span>
        </div>
        <ProgressBar
          value={progress}
          tone={
            goal.priority === 'Alta'
              ? 'primary'
              : goal.priority === 'Média'
                ? 'light'
                : 'deep'
          }
        />
        <span className='goal-row-values'>
          {currency(goal.current)} de {currency(goal.target)}
        </span>
      </div>
      {!compact && (
        <span
          className={`priority-pill priority-${goal.priority.toLowerCase()}`}
        >
          {goal.priority}
        </span>
      )}
    </div>
  )
}

export function Modal({
  title,
  description,
  children,
  onClose,
}: {
  title: string
  description: string
  children: ReactNode
  onClose: () => void
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])
  return (
    <div
      className='modal-backdrop'
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className='modal-card'
        role='dialog'
        aria-modal='true'
        aria-labelledby='modal-title'
      >
        <div className='modal-heading'>
          <div>
            <h2 id='modal-title'>{title}</h2>
            <p>{description}</p>
          </div>
          <button className='icon-button' onClick={onClose} aria-label='Fechar'>
            <Icon src='/icons/close.svg' />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { categoryColors, legacyDemoGoals, legacyDemoTransactions } from './data/demoData'
import type { Goal, Transaction, TransactionType } from './data/demoData'
import { getAssistantReply } from './services/assistant'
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
  IconX
} from '@tabler/icons-react'

type Page = 'overview' | 'movements' | 'planning' | 'goals' | 'simulator' | 'assistant' | 'settings'
type Theme = 'light' | 'dark'

type Message = { role: 'assistant' | 'user'; content: string }
type MonthlyBalance = { key: string; label: string; balance: number; hasTransactions: boolean }

const navItems: { id: Page; label: string; icon: string }[] = [
  { id: 'overview', label: 'Visão geral', icon: '/icons/home.svg' },
  { id: 'movements', label: 'Movimentações', icon: '/icons/movements.svg' },
  { id: 'planning', label: 'Planejamento', icon: '/icons/planning.svg' },
  { id: 'goals', label: 'Metas', icon: '/icons/goals.svg' },
  { id: 'simulator', label: 'Simulador', icon: '/icons/simulator.svg' },
  { id: 'assistant', label: 'Assistente IA', icon: '/icons/assistant.svg' },
  { id: 'settings', label: 'Configurações', icon: '/icons/settings.svg' },
]

const pageTitles: Record<Page, { title: string; subtitle: string }> = {
  overview: { title: 'Visão geral', subtitle: 'Veja como está sua vida financeira neste mês.' },
  movements: { title: 'Movimentações', subtitle: 'Acompanhe tudo o que entra e sai.' },
  planning: { title: 'Seu planejamento', subtitle: 'Um caminho possível para alcançar seus objetivos.' },
  goals: { title: 'Suas metas', subtitle: 'Acompanhe cada conquista no seu ritmo.' },
  simulator: { title: 'Simulador financeiro', subtitle: 'Teste possibilidades sem alterar seus dados reais.' },
  assistant: { title: 'Assistente financeiro', subtitle: 'Converse sobre seus planos e tire dúvidas.' },
  settings: { title: 'Configurações', subtitle: 'Personalize sua experiência e gerencie seus dados.' },
}

const currency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const chartColorsByTone: Record<string, string> = {
  green: '#23996A',
  blue: '#4E91CC',
  orange: '#E77372',
  purple: '#8E6AB4',
  yellow: '#F2C34B',
  pink: '#D46CA6',
  red: '#D95D5D',
  teal: '#43A9A1',
  gray: '#87958D',
}

const dateBR = (value: string) => {
  if (!value) return '—'
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

const todayISO = () => {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

function readStored<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key)
    return stored ? (JSON.parse(stored) as T) : fallback
  } catch {
    return fallback
  }
}

function readStoredRecords<T>(key: string, demoRecords: T[]): T[] {
  const records = readStored<T[]>(key, [])
  if (JSON.stringify(records) === JSON.stringify(demoRecords)) {
    localStorage.removeItem(key)
    return []
  }
  return records
}


const iconMap = {
  home: IconHome,
  movements: IconArrowsLeftRight,
  planning: IconCalendar,
  goals: IconTargetArrow,
  simulator: IconCalculator,
  assistant: IconSparkles,
  settings: IconSettings,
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

function Icon({ src, className = '' }: { src: string; className?: string }) {
  const iconName = src.split('/').pop()?.replace('.svg', '') ?? ''
  const IconComponent = iconMap[iconName as keyof typeof iconMap] ?? IconDots

  return (
    <span className={`icon-slot ${className}`} aria-hidden="true">
      <IconComponent size="100%" stroke={1.8} />
    </span>
  )
}


function Brand() {
  return (
    <div className="brand-lockup">
      <span className="brand-leaf" aria-hidden="true" />
      <span>Compasso</span>
    </div>
  )
}

function Sidebar({ activePage, onNavigate, mobileOpen, onClose }: {
  activePage: Page
  onNavigate: (page: Page) => void
  mobileOpen: boolean
  onClose: () => void
}) {
  return (
    <>
      {mobileOpen && <button className="mobile-scrim" aria-label="Fechar menu" onClick={onClose} />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top">
          <Brand />
          <button className="icon-button sidebar-close" aria-label="Fechar menu" onClick={onClose}>
            <Icon src="/icons/close.svg" />
          </button>
        </div>
        <nav className="primary-nav" aria-label="Navegação principal">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => { onNavigate(item.id); onClose() }}
            >
              <Icon src={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-prompt">
            <span className="mini-leaf" aria-hidden="true" />
            <p>Organize o seu ritmo e planeje seu futuro.</p>
          </div>
          <div className="sidebar-version">COMPASSO <span>•</span> VERSÃO 1.0</div>
        </div>
      </aside>
    </>
  )
}

function PageHeader({ page, onMenu, onAdd }: { page: Page; onMenu: () => void; onAdd: () => void }) {
  const [month, setMonth] = useState('Dezembro 2026')
  const titles = pageTitles[page]
  return (
    <header className="page-header">
      <div className="header-title-wrap">
        <button className="icon-button menu-trigger" onClick={onMenu} aria-label="Abrir menu">
          <Icon src="/icons/menu.svg" />
        </button>
        <div>
          <div className="eyebrow">SEU ESPAÇO FINANCEIRO</div>
          <h1>{page === 'overview' ? 'Bom dia!' : titles.title}</h1>
          <p>{page === 'overview' ? 'Veja como está sua vida financeira neste mês.' : titles.subtitle}</p>
        </div>
      </div>
      <div className="header-actions">
        {page !== 'assistant' && page !== 'settings' && (
          <label className="month-select">
            <Icon src="/icons/calendar.svg" />
            <select value={month} onChange={(event) => setMonth(event.target.value)} aria-label="Selecionar mês">
              <option>Dezembro 2026</option>
              <option>Novembro 2026</option>
              <option>Outubro 2026</option>
            </select>
          </label>
        )}
        {page === 'movements' && (
          <button className="button button-primary" onClick={onAdd}>
            <Icon src="/icons/plus.svg" /> Nova movimentação
          </button>
        )}
        <button className="profile-button" onClick={() => window.dispatchEvent(new CustomEvent('compasso:navigate-settings'))} aria-label="Abrir configurações do perfil">
          <span className="avatar avatar-small">YL</span>
          <span className="profile-name">Yan Lucas</span>
          <span className="profile-caret">⌄</span>
        </button>
      </div>
    </header>
  )
}

function StatCard({ label, value, icon, tone, helper }: {
  label: string; value: string; icon: string; tone: 'mint' | 'green' | 'rose' | 'soft'; helper?: string
}) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <div className="stat-card-top">
        <span className="stat-icon"><Icon src={icon} /></span>
        {helper && <span className="stat-helper">{helper}</span>}
      </div>
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
    </article>
  )
}

function ProgressBar({ value, tone = 'primary' }: { value: number; tone?: 'primary' | 'light' | 'deep' | 'gold' }) {
  const width = Math.max(0, Math.min(100, value))
  return (
    <div className="progress-track">
      <div className={`progress-fill progress-${tone}`} style={{ width: `${width}%` }} />
    </div>
  )
}

function compactCurrency(value: number) {
  const sign = value < 0 ? '−' : ''
  const amount = Math.abs(value)
  if (amount >= 1000000) return `${sign}R$ ${(amount / 1000000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  if (amount >= 1000) return `${sign}R$ ${(amount / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`
  return `${sign}R$ ${Math.round(amount)}`
}

function TrendChart({ data }: { data: MonthlyBalance[] }) {
  if (!data.some((month) => month.hasTransactions)) {
    return <div className="chart-empty-state">Registre movimentações para visualizar sua evolução financeira.</div>
  }

  let minimum = Math.min(0, ...data.map((month) => month.balance))
  let maximum = Math.max(0, ...data.map((month) => month.balance))
  if (minimum === maximum) {
    minimum = -1
    maximum = 1
  }
  const range = maximum - minimum
  const yFor = (value: number) => 132 - ((value - minimum) / range) * 112
  const xFor = (index: number) => data.length === 1 ? 152 : 12 + index * (280 / (data.length - 1))
  const points = data.map((month, index) => `${xFor(index)},${yFor(month.balance)}`).join(' ')
  const baseline = yFor(0)
  const ticks = [0, 1, 2, 3, 4].map((index) => maximum - (range * index) / 4)

  return (
    <div className="trend-chart">
      <div className="chart-y-labels">{ticks.map((tick, index) => <span key={index}>{compactCurrency(tick)}</span>)}</div>
      <div className="chart-main">
        <svg viewBox="0 0 304 142" preserveAspectRatio="none" role="img" aria-label="Saldo mensal calculado a partir das movimentações">
          <defs>
            <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#37A879" stopOpacity=".22" />
              <stop offset="100%" stopColor="#37A879" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[20, 48, 76, 104, 132].map((y) => <line key={y} x1="0" x2="304" y1={y} y2={y} className="chart-gridline" />)}
          <polygon points={`${xFor(0)},${baseline} ${points} ${xFor(data.length - 1)},${baseline}`} fill="url(#trendFill)" />
          <polyline points={points} fill="none" stroke="#23996A" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
          {data.map((month, index) => (
            <circle key={month.key} cx={xFor(index)} cy={yFor(month.balance)} r="4.3" fill="#23996A">
              <title>{`${month.label}: ${currency(month.balance)} de saldo líquido`}</title>
            </circle>
          ))}
        </svg>
        <div className="chart-x-labels">{data.map((month) => <span key={month.key}>{month.label}</span>)}</div>
      </div>
    </div>
  )
}

function DonutChart({ items }: { items: { category: string; amount: number; color: string }[] }) {
  const total = items.reduce((sum, item) => sum + item.amount, 0)
  if (total === 0) {
    return <div className="chart-empty-state">Registre despesas para ver a distribuição por categoria.</div>
  }

  let position = 0
  const slices = items.map((item) => {
    const start = position
    position += (item.amount / total) * 100
    return `${item.color} ${start}% ${position}%`
  })

  return (
    <div
      className="donut-chart"
      style={{ background: `conic-gradient(${slices.join(', ')})` }}
      role="img"
      aria-label={`Distribuição das despesas: ${items.map((item) => `${item.category} ${Math.round(item.amount / total * 100)}%`).join(', ')}`}
    />
  )
}

function CategoryPill({ category }: { category: string }) {
  const tone = categoryColors[category] ?? 'gray'
  return <span className={`category-pill pill-${tone}`}>{category}</span>
}

function TransactionTable({ items, onDelete }: { items: Transaction[]; onDelete?: (id: string) => void }) {
  if (!items.length) return <div className="empty-state">Nenhuma movimentação encontrada.</div>
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr><th>Descrição</th><th>Categoria</th><th>Data</th><th>Tipo</th><th className="align-right">Valor</th>{onDelete && <th aria-label="Ações" />}</tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td><span className="transaction-name"><span className={`transaction-mark ${item.type === 'Entrada' ? 'mark-in' : 'mark-out'}`} />{item.description}</span></td>
              <td><CategoryPill category={item.category} /></td>
              <td className="date-cell">{dateBR(item.date)}</td>
              <td><span className={`type-pill ${item.type === 'Entrada' ? 'type-in' : 'type-out'}`}>{item.type}</span></td>
              <td className={`align-right amount-cell ${item.type === 'Entrada' ? 'amount-in' : 'amount-out'}`}>{item.type === 'Entrada' ? '+' : '−'} {currency(item.amount)}</td>
              {onDelete && <td><button className="text-action danger-action" onClick={() => onDelete(item.id)}>Excluir</button></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function GoalProgressRow({ goal, compact = false }: { goal: Goal; compact?: boolean }) {
  const progress = Math.round((goal.current / goal.target) * 100)
  return (
    <div className={`goal-progress-row ${compact ? 'goal-row-compact' : ''}`}>
      <div className="goal-row-icon"><Icon src={goal.icon} /></div>
      <div className="goal-row-info">
        <div className="goal-row-heading"><strong>{goal.name}</strong><span>{progress}%</span></div>
        <ProgressBar value={progress} tone={goal.priority === 'Alta' ? 'primary' : goal.priority === 'Média' ? 'light' : 'deep'} />
        <span className="goal-row-values">{currency(goal.current)} de {currency(goal.target)}</span>
      </div>
      {!compact && <span className={`priority-pill priority-${goal.priority.toLowerCase()}`}>{goal.priority}</span>}
    </div>
  )
}

function OverviewPage({ transactions, goals, income, expenses, balance, onGoGoals }: {
  transactions: Transaction[]; goals: Goal[]; income: number; expenses: number; balance: number; onGoGoals: () => void
}) {
  const [chartMonthCount, setChartMonthCount] = useState(5)
  const chartData = useMemo(() => {
    const now = new Date()
    const months = Array.from({ length: chartMonthCount }, (_, index) => {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - chartMonthCount + index + 1, 1)
      const year = monthDate.getFullYear()
      const month = String(monthDate.getMonth() + 1).padStart(2, '0')
      return {
        key: `${year}-${month}`,
        label: new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(monthDate).replace('.', ''),
        balance: 0,
        hasTransactions: false,
      }
    })
    const totals = new Map(months.map((month) => [month.key, 0]))
    const activeMonths = new Set<string>()
    transactions.forEach((item) => {
      const key = item.date.slice(0, 7)
      if (totals.has(key)) {
        totals.set(key, (totals.get(key) ?? 0) + (item.type === 'Entrada' ? item.amount : -item.amount))
        activeMonths.add(key)
      }
    })
    return months.map((month) => ({
      ...month,
      balance: totals.get(month.key) ?? 0,
      hasTransactions: activeMonths.has(month.key),
    }))
  }, [transactions, chartMonthCount])
  const expenseCategories = useMemo(() => {
    const totals = new Map<string, number>()
    transactions.filter((item) => item.type === 'Saída').forEach((item) => {
      totals.set(item.category, (totals.get(item.category) ?? 0) + item.amount)
    })
    return [...totals.entries()]
      .map(([category, amount]) => ({
        category,
        amount,
        color: chartColorsByTone[categoryColors[category] ?? 'gray'],
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [transactions])
  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const totalSaved = goals.reduce((sum, goal) => sum + goal.current, 0)
  return (
    <div className="page-content">
      <section className="stats-grid">
        <StatCard label="Saldo disponível" value={currency(balance)} icon="/icons/wallet.svg" tone="mint" helper="Neste mês" />
        <StatCard label="Receitas" value={currency(income)} icon="/icons/arrow-up.svg" tone="green" helper="Entradas" />
        <StatCard label="Despesas" value={currency(expenses)} icon="/icons/arrow-down.svg" tone="rose" helper="Saídas" />
        <StatCard label="Economizado" value={currency(totalSaved)} icon="/icons/piggy-bank.svg" tone="soft" helper="Nas metas" />
      </section>

      <section className="overview-grid">
        <article className="panel chart-panel">
          <div className="panel-heading"><div><h2>Evolução financeira</h2><p>Saldo líquido mensal das movimentações</p></div><label className="subtle-select"><span className="sr-only">Período do gráfico</span><select value={chartMonthCount} onChange={(event) => setChartMonthCount(Number(event.target.value))}><option value={3}>Últimos 3 meses</option><option value={5}>Últimos 5 meses</option><option value={6}>Últimos 6 meses</option><option value={12}>Últimos 12 meses</option></select></label></div>
          <TrendChart data={chartData} />
        </article>
        <article className="panel distribution-panel">
          <div className="panel-heading"><div><h2>Para onde vai seu dinheiro</h2><p>Distribuição das despesas</p></div></div>
          <div className="distribution-content">
            <DonutChart items={expenseCategories} />
            {expenseCategories.length > 0 && <div className="legend-list">
              {expenseCategories.map((item) => <div key={item.category}><i className="legend-dot" style={{ backgroundColor: item.color }} /><span>{item.category}</span><strong>{Math.round(item.amount / expenses * 100)}%</strong></div>)}
            </div>}
          </div>
        </article>
      </section>

      <section className="bottom-grid">
        <article className="panel goals-summary-panel">
          <div className="panel-heading"><div><h2>Metas em andamento</h2><p>Pequenos passos também são progresso.</p></div><button className="link-button" onClick={onGoGoals}>Ver todas <span>→</span></button></div>
          <div className="goal-summary-list">
            {goals.length ? goals.slice(0, 2).map((goal) => <GoalProgressRow key={goal.id} goal={goal} compact />) : <div className="empty-state">Crie uma meta para acompanhar seu progresso aqui.</div>}
          </div>
        </article>
        <article className="panel insight-panel">
          <div className="insight-icon"><Icon src="/icons/sparkles.svg" /></div>
          <div><span className="insight-kicker">UM PASSO DE CADA VEZ</span><h2>Seu dinheiro, suas escolhas.</h2><p>Com o planejamento em dia, fica mais fácil entender o que cabe agora e o que pode esperar.</p><button className="link-button" onClick={onGoGoals}>Acompanhar minhas metas <span>→</span></button></div>
        </article>
      </section>

      <section className="panel recent-panel">
        <div className="panel-heading"><div><h2>Movimentações recentes</h2><p>As últimas entradas e saídas registradas.</p></div><button className="link-button" onClick={() => window.dispatchEvent(new CustomEvent('compasso:navigate-movements'))}>Ver movimentações <span>→</span></button></div>
        <TransactionTable items={recent} />
      </section>
    </div>
  )
}

function MovementsPage({ transactions, onDelete }: { transactions: Transaction[]; onDelete: (id: string) => void }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Todas as categorias')
  const [type, setType] = useState('Todos os tipos')
  const [period, setPeriod] = useState('Este mês')
  const categories = [...new Set(transactions.map((item) => item.category))]
  const filtered = useMemo(() => transactions.filter((item) => {
    const matchesSearch = `${item.description} ${item.category}`.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = category === 'Todas as categorias' || item.category === category
    const matchesType = type === 'Todos os tipos' || item.type === type
    const matchesPeriod = period === 'Todo o período' || (period === 'Este mês' ? item.date.startsWith('2026-12') : item.date >= '2026-10-01')
    return matchesSearch && matchesCategory && matchesType && matchesPeriod
  }).sort((a, b) => b.date.localeCompare(a.date)), [transactions, search, category, type, period])
  const totalIn = transactions.filter((item) => item.type === 'Entrada').reduce((sum, item) => sum + item.amount, 0)
  const totalOut = transactions.filter((item) => item.type === 'Saída').reduce((sum, item) => sum + item.amount, 0)
  return (
    <div className="page-content">
      <div className="movement-summary">
        <div className="movement-total total-in"><span className="movement-total-icon"><Icon src="/icons/arrow-up.svg" /></span><div><span>Entradas registradas</span><strong>{currency(totalIn)}</strong></div></div>
        <div className="movement-total total-out"><span className="movement-total-icon"><Icon src="/icons/arrow-down.svg" /></span><div><span>Saídas registradas</span><strong>{currency(totalOut)}</strong></div></div>
      </div>
      <section className="panel movements-panel">
        <div className="filter-toolbar">
          <label className="select-control"><span className="sr-only">Período</span><select value={period} onChange={(e) => setPeriod(e.target.value)}><option>Este mês</option><option>Últimos 3 meses</option><option>Todo o período</option></select></label>
          <label className="select-control"><span className="sr-only">Categoria</span><select value={category} onChange={(e) => setCategory(e.target.value)}><option>Todas as categorias</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="select-control"><span className="sr-only">Tipo</span><select value={type} onChange={(e) => setType(e.target.value)}><option>Todos os tipos</option><option>Entrada</option><option>Saída</option></select></label>
          <label className="search-control"><Icon src="/icons/search.svg" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar movimentação..." /></label>
        </div>
        <div className="table-heading-row"><div><h2>Histórico</h2><p>{filtered.length} movimentação(ões) encontrada(s)</p></div><span className="table-caption">Valores em reais (R$)</span></div>
        <TransactionTable items={filtered} onDelete={onDelete} />
      </section>
    </div>
  )
}

function PlanningPage({ income, expenses, balance, goals, onGoGoals }: {
  income: number; expenses: number; balance: number; goals: Goal[]; onGoGoals: () => void
}) {
  const allocations = [
    { name: 'Objetivos', amount: Math.round(balance * 0.41), tone: 'primary' as const, description: 'Construindo suas próximas conquistas' },
    { name: 'Reserva', amount: Math.round(balance * 0.27), tone: 'light' as const, description: 'Mais tranquilidade para imprevistos' },
    { name: 'Dinheiro livre', amount: balance - Math.round(balance * 0.41) - Math.round(balance * 0.27), tone: 'deep' as const, description: 'Para aproveitar sem sair do plano' },
  ]
  return (
    <div className="page-content">
      <section className="planning-summary stats-grid">
        <StatCard label="Sua renda mensal" value={currency(income)} icon="/icons/wallet.svg" tone="mint" />
        <StatCard label="Despesas previstas" value={currency(expenses)} icon="/icons/arrow-down.svg" tone="rose" />
        <StatCard label="Disponível para distribuir" value={currency(balance)} icon="/icons/piggy-bank.svg" tone="green" />
      </section>
      <section className="planning-grid">
        <article className="panel allocation-panel">
          <div className="panel-heading"><div><h2>Distribuição sugerida</h2><p>Uma proposta para organizar o valor que sobra.</p></div><span className="status-chip"><span /> Plano-base</span></div>
          <div className="allocation-total"><span>Valor disponível</span><strong>{currency(balance)}</strong></div>
          <div className="allocation-bars">
            {allocations.map((item) => <div className="allocation-item" key={item.name}><div className="allocation-meta"><div><strong>{item.name}</strong><span>{item.description}</span></div><strong>{currency(item.amount)}</strong></div><ProgressBar value={balance > 0 ? item.amount / balance * 100 : 0} tone={item.tone} /></div>)}
          </div>
          <div className="planning-note"><Icon src="/icons/sparkles.svg" /><p>Esta é uma sugestão inicial. Ajuste os valores conforme suas prioridades e sua realidade.</p></div>
        </article>
        <article className="panel planning-breakdown">
          <div className="panel-heading"><div><h2>Visão do mês</h2><p>Como seu dinheiro está organizado.</p></div></div>
          <div className="breakdown-row"><span>Receitas</span><strong className="text-green">{currency(income)}</strong></div>
          <div className="breakdown-row"><span>Despesas</span><strong className="text-rose">− {currency(expenses)}</strong></div>
          <div className="breakdown-row breakdown-total"><span>Saldo após despesas</span><strong>{currency(balance)}</strong></div>
          <div className="breakdown-footnote">Os cálculos são feitos pelo sistema com base nos lançamentos cadastrados.</div>
        </article>
      </section>
      <section className="panel planning-goals-panel">
        <div className="panel-heading"><div><h2>Metas que fazem parte do seu plano</h2><p>Continue no seu ritmo. Cada valor guardado conta.</p></div><button className="link-button" onClick={onGoGoals}>Gerenciar metas <span>→</span></button></div>
        <div className="planning-goal-list">{goals.map((goal) => <GoalProgressRow key={goal.id} goal={goal} />)}</div>
      </section>
    </div>
  )
}

function GoalsPage({ goals, onAddGoal }: { goals: Goal[]; onAddGoal: () => void }) {
  const totalSaved = goals.reduce((sum, goal) => sum + goal.current, 0)
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0)
  const overall = totalTarget > 0 ? Math.round(totalSaved / totalTarget * 100) : 0
  return (
    <div className="page-content">
      <section className="goal-overview-card">
        <div className="goal-overview-copy"><span className="eyebrow eyebrow-light">SEU PROGRESSO</span><h2>Grandes planos começam com passos possíveis.</h2><p>Você já juntou <strong>{currency(totalSaved)}</strong> para os seus objetivos.</p></div>
        <div className="goal-overview-progress"><div className="goal-overview-number">{overall}%</div><ProgressBar value={overall} tone="light" /><span>do valor total das metas</span></div>
      </section>
      <div className="section-title-row"><div><h2>Todos os objetivos</h2><p>Defina prioridades, acompanhe valores e revise seus prazos.</p></div><button className="button button-primary" onClick={onAddGoal}><Icon src="/icons/plus.svg" /> Nova meta</button></div>
      <section className="goals-card-grid">
        {goals.map((goal) => {
          const progress = Math.round(goal.current / goal.target * 100)
          return <article className="panel goal-card" key={goal.id}>
            <div className="goal-card-top"><span className="goal-large-icon"><Icon src={goal.icon} /></span><span className={`priority-pill priority-${goal.priority.toLowerCase()}`}>{goal.priority} prioridade</span></div>
            <h3>{goal.name}</h3><p className="goal-deadline">Prazo: {dateBR(goal.deadline)}</p>
            <div className="goal-card-values"><strong>{currency(goal.current)}</strong><span>de {currency(goal.target)}</span></div>
            <ProgressBar value={progress} />
            <div className="goal-card-bottom"><span>{progress}% concluído</span><span>Faltam {currency(Math.max(goal.target - goal.current, 0))}</span></div>
          </article>
        })}
        <button className="new-goal-card" onClick={onAddGoal}><span className="new-goal-plus">+</span><strong>Adicionar novo objetivo</strong><span>Transforme mais um plano em meta.</span></button>
      </section>
    </div>
  )
}

function SimulatorPage({ balance }: { balance: number }) {
  const [incomeChange, setIncomeChange] = useState(0)
  const [newExpense, setNewExpense] = useState(300)
  const [extraSavings, setExtraSavings] = useState(0)
  const [months, setMonths] = useState(8)
  const simulatedBalance = balance + incomeChange - newExpense - extraSavings
  const difference = simulatedBalance - balance
  const safeMax = Math.max(Math.abs(balance), Math.abs(simulatedBalance), 1)
  const barHeight = (value: number) => Math.min(150, Math.max(8, Math.abs(value) / safeMax * 150))
  return (
    <div className="page-content">
      <div className="simulator-banner"><div className="banner-symbol"><Icon src="/icons/sparkles.svg" /></div><div><strong>Um espaço para testar sem medo.</strong><p>As alterações aqui são apenas simulações e não modificam suas movimentações reais.</p></div></div>
      <section className="simulator-grid">
        <article className="panel simulator-controls">
          <div className="panel-heading"><div><h2>Simular cenário</h2><p>Altere os valores para ver o impacto.</p></div></div>
          <label className="field-label" htmlFor="income-change">Variação da renda mensal</label>
          <div className="input-with-prefix"><span>R$</span><input id="income-change" type="number" value={incomeChange} onChange={(e) => setIncomeChange(Number(e.target.value))} /></div>
          <label className="field-label" htmlFor="new-expense">Nova despesa</label>
          <div className="input-with-prefix"><span>R$</span><input id="new-expense" type="number" min="0" value={newExpense} onChange={(e) => setNewExpense(Math.max(0, Number(e.target.value)))} /></div>
          <label className="field-label" htmlFor="extra-savings">Valor adicional para uma meta</label>
          <div className="input-with-prefix"><span>R$</span><input id="extra-savings" type="number" min="0" value={extraSavings} onChange={(e) => setExtraSavings(Math.max(0, Number(e.target.value)))} /></div>
          <label className="field-label" htmlFor="goal-months">Prazo da meta</label>
          <select id="goal-months" className="full-select" value={months} onChange={(e) => setMonths(Number(e.target.value))}><option value={3}>3 meses</option><option value={6}>6 meses</option><option value={8}>8 meses</option><option value={12}>12 meses</option><option value={18}>18 meses</option></select>
          <div className="simulator-hint">Você pode experimentar diferentes combinações. O cenário atual permanece intacto.</div>
        </article>
        <article className="panel simulator-impact">
          <div className="panel-heading"><div><h2>Impacto no planejamento</h2><p>Comparação com seu saldo atual.</p></div><span className="live-chip"><i /> Ao vivo</span></div>
          <div className="impact-main"><span>Saldo disponível estimado</span><div className="impact-numbers"><strong>{currency(balance)}</strong><span>→</span><strong className={simulatedBalance < 0 ? 'text-rose' : difference < 0 ? 'text-warning' : 'text-green'}>{currency(simulatedBalance)}</strong></div><span className={`impact-change ${difference < 0 ? 'negative' : 'positive'}`}>{difference > 0 ? '+' : ''}{currency(difference)} em relação ao atual</span></div>
          <div className="comparison-chart">
            <div className="comparison-column"><div className={`comparison-bar ${balance < 0 ? 'bar-negative' : 'bar-current'}`} style={{ height: `${barHeight(balance)}px` }} /><strong>{currency(balance)}</strong><span>Atual</span></div>
            <div className="comparison-arrow">→</div>
            <div className="comparison-column"><div className={`comparison-bar ${simulatedBalance < 0 ? 'bar-negative' : 'bar-simulated'}`} style={{ height: `${barHeight(simulatedBalance)}px` }} /><strong>{currency(simulatedBalance)}</strong><span>Simulado</span></div>
          </div>
          <div className="impact-footer"><span>Prazo selecionado</span><strong>{months} meses</strong><span>Valor mensal necessário para formar uma reserva de R$ 1.000:</span><strong>{currency(1000 / months)}</strong></div>
        </article>
      </section>
      <section className="panel simulator-advice"><div className="advice-icon"><Icon src="/icons/sparkles.svg" /></div><div><span className="insight-kicker">LEITURA DO CENÁRIO</span><h3>{simulatedBalance < 0 ? 'Atenção: o cenário fica acima do saldo disponível.' : difference < 0 ? 'Esse cenário reduz seu dinheiro livre.' : 'Esse cenário mantém um saldo positivo.'}</h3><p>{simulatedBalance < 0 ? 'Considere reduzir a nova despesa, rever o valor destinado à meta ou aumentar o prazo antes de assumir esse compromisso.' : `Com os valores informados, sua margem estimada fica em ${currency(simulatedBalance)}. Compare esse resultado com suas despesas essenciais e metas prioritárias.`}</p></div></section>
    </div>
  )
}

function AssistantPage({ balance }: { balance: number }) {
  const [messages, setMessages] = useState<Message[]>([{ role: 'assistant', content: 'Olá! Eu sou o assistente financeiro do Compasso. Posso ajudar você a entender seu planejamento, avaliar possibilidades e pensar nos próximos passos.' }])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, sending])

  async function sendMessage(value = input) {
    const question = value.trim()
    if (!question || sending) return
    setMessages((current) => [...current, { role: 'user', content: question }])
    setInput('')
    setSending(true)
    try {
      const reply = await getAssistantReply(question, balance)
      setMessages((current) => [...current, { role: 'assistant', content: reply }])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="page-content assistant-content">
      <section className="assistant-shell panel">
        <div className="assistant-topline"><div className="assistant-identity"><div className="assistant-avatar"><span className="assistant-face">●‿●</span></div><div><strong>Assistente do Compasso</strong><span><i /> Disponível para conversar</span></div></div><span className="assistant-local-label">MODO DEMONSTRAÇÃO</span></div>
        <div className="chat-messages">
          {messages.map((message, index) => <div className={`chat-row ${message.role === 'user' ? 'chat-user' : 'chat-assistant'}`} key={`${message.role}-${index}`}>
            {message.role === 'assistant' && <div className="chat-mini-avatar">C</div>}
            <div className="chat-bubble">{message.content}</div>
            {message.role === 'user' && <div className="chat-user-avatar">YL</div>}
          </div>)}
          {sending && <div className="chat-row chat-assistant"><div className="chat-mini-avatar">C</div><div className="chat-bubble typing-indicator"><i /><i /><i /></div></div>}
          <div ref={bottomRef} />
        </div>
        <div className="suggestion-area"><span>EXPERIMENTE PERGUNTAR</span><div className="suggestion-chips"><button onClick={() => sendMessage('Qual meta devo priorizar?')}>Qual meta devo priorizar?</button><button onClick={() => sendMessage('Posso fazer uma compra este mês?')}>Posso fazer uma compra?</button><button onClick={() => sendMessage('Como posso organizar minhas economias?')}>Como organizar minhas economias?</button></div></div>
        <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); void sendMessage() }}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Digite sua pergunta..." aria-label="Digite sua pergunta" /><button className="send-button" type="submit" disabled={!input.trim() || sending} aria-label="Enviar mensagem"><Icon src="/icons/send.svg" /><span>Enviar</span></button></form>
        <p className="assistant-disclaimer"><Icon src="/icons/lock.svg" /> As respostas desta prévia são demonstrativas. Os cálculos financeiros devem ser realizados pelo sistema.</p>
      </section>
    </div>
  )
}

function SettingsPage({ onExport, onImport, theme, onThemeChange }: {
  onExport: () => void
  onImport: (file: File) => void
  theme: Theme
  onThemeChange: (theme: Theme) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [notifications, setNotifications] = useState(true)
  return (
    <div className="page-content settings-content">
      <section className="panel settings-section">
        <div className="settings-section-heading"><div><h2>Perfil do usuário</h2><p>Informações básicas da sua conta local.</p></div></div>
        <div className="profile-card"><div className="avatar avatar-large">YL</div><div className="profile-details"><strong>Yan Lucas</strong><span>Seu espaço pessoal no Compasso</span></div><button className="button button-outline" type="button">Editar perfil</button></div>
      </section>
      <section className="panel settings-section">
        <div className="settings-section-heading"><div><h2>Preferências da aplicação</h2><p>Escolha como prefere utilizar o Compasso.</p></div></div>
        <div className="setting-row"><div className="setting-label"><span className="setting-icon"><Icon src="/icons/moon.svg" /></span><div><strong>Tema</strong><span>Aparência da aplicação</span></div></div><select className="settings-select" value={theme} onChange={(event) => onThemeChange(event.target.value === 'dark' ? 'dark' : 'light')} aria-label="Tema da aplicação"><option value="light">Claro</option><option value="dark">Escuro</option></select></div>
        <div className="setting-row"><div className="setting-label"><span className="setting-icon"><Icon src="/icons/bell.svg" /></span><div><strong>Notificações</strong><span>Lembretes sobre metas e planejamento</span></div></div><button className={`toggle ${notifications ? 'toggle-on' : ''}`} onClick={() => setNotifications((value) => !value)} aria-pressed={notifications}><span /></button></div>
      </section>
      <section className="panel settings-section">
        <div className="settings-section-heading"><div><h2>Dados e backup</h2><p>Salve uma cópia ou recupere seus dados financeiros.</p></div></div>
        <div className="backup-actions"><button className="button button-primary" onClick={onExport}><Icon src="/icons/download.svg" /> Exportar dados</button><button className="button button-outline" onClick={() => fileRef.current?.click()}><Icon src="/icons/upload.svg" /> Importar backup</button><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) onImport(file); event.currentTarget.value = '' }} /></div>
        <div className="privacy-note"><Icon src="/icons/lock.svg" /><p><strong>Seus dados ficam no seu dispositivo.</strong><br />Nesta prévia, as informações são armazenadas no navegador. Na versão completa, o armazenamento deverá ser integrado ao banco SQLite local.</p></div>
      </section>
      <section className="settings-footer"><span>COMPASSO • VERSÃO 1.0.0</span><span>Organize o seu ritmo e planeje seu futuro.</span></section>
    </div>
  )
}

function Modal({ title, description, children, onClose }: { title: string; description: string; children: ReactNode; onClose: () => void }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><h2 id="modal-title">{title}</h2><p>{description}</p></div><button className="icon-button" onClick={onClose} aria-label="Fechar"><Icon src="/icons/close.svg" /></button></div>{children}</section></div>
}

function TransactionModal({ onClose, onSave }: { onClose: () => void; onSave: (item: Omit<Transaction, 'id'>) => void }) {
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Moradia')
  const [date, setDate] = useState(todayISO())
  const [type, setType] = useState<TransactionType>('Saída')
  const [amount, setAmount] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = Number(amount.replace(',', '.'))
    if (!description.trim() || !date || !Number.isFinite(parsed) || parsed <= 0) return
    onSave({ description: description.trim(), category, date, type, amount: parsed })
  }
  return <Modal title="Nova movimentação" description="Registre uma entrada ou saída para atualizar seu planejamento." onClose={onClose}>
    <form className="modal-form" onSubmit={submit}>
      <label className="field-label">Descrição<input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex.: Conta de luz" /></label>
      <div className="form-two-cols"><label className="field-label">Tipo<select value={type} onChange={(e) => setType(e.target.value as TransactionType)}><option>Saída</option><option>Entrada</option></select></label><label className="field-label">Categoria<select value={category} onChange={(e) => setCategory(e.target.value)}>{['Renda', 'Renda extra', 'Moradia', 'Alimentação', 'Contas', 'Transporte', 'Educação', 'Saúde', 'Lazer', 'Outros'].map((value) => <option key={value}>{value}</option>)}</select></label></div>
      <div className="form-two-cols"><label className="field-label">Valor (R$)<input required type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" /></label><label className="field-label">Data<input required type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label></div>
      <div className="modal-actions"><button type="button" className="button button-ghost" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary">Salvar movimentação</button></div>
    </form>
  </Modal>
}

function GoalModal({ onClose, onSave }: { onClose: () => void; onSave: (goal: Omit<Goal, 'id'>) => void }) {
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [current, setCurrent] = useState('0')
  const [deadline, setDeadline] = useState('2027-12-31')
  const [priority, setPriority] = useState<Goal['priority']>('Média')
  function submit(event: FormEvent) {
    event.preventDefault()
    const targetValue = Number(target)
    const currentValue = Number(current)
    if (!name.trim() || targetValue <= 0 || currentValue < 0 || currentValue > targetValue) return
    onSave({ name: name.trim(), target: targetValue, current: currentValue, deadline, priority, icon: '/icons/goals.svg' })
  }
  return <Modal title="Criar nova meta" description="Dê um nome ao seu objetivo e defina um valor para acompanhar sua evolução." onClose={onClose}>
    <form className="modal-form" onSubmit={submit}>
      <label className="field-label">Nome do objetivo<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Fazer uma viagem" /></label>
      <div className="form-two-cols"><label className="field-label">Valor desejado (R$)<input required type="number" min="1" step="0.01" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="5000" /></label><label className="field-label">Já economizado (R$)<input type="number" min="0" step="0.01" value={current} onChange={(e) => setCurrent(e.target.value)} /></label></div>
      <div className="form-two-cols"><label className="field-label">Prazo<input required type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></label><label className="field-label">Prioridade<select value={priority} onChange={(e) => setPriority(e.target.value as Goal['priority'])}><option>Alta</option><option>Média</option><option>Baixa</option></select></label></div>
      <div className="modal-actions"><button type="button" className="button button-ghost" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary">Criar meta</button></div>
    </form>
  </Modal>
}

export default function App() {
  const [activePage, setActivePage] = useState<Page>('overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [transactionModal, setTransactionModal] = useState(false)
  const [goalModal, setGoalModal] = useState(false)
  const [toast, setToast] = useState('')
  const [theme, setTheme] = useState<Theme>(() => readStored<Theme>('compasso:theme', 'light') === 'dark' ? 'dark' : 'light')
  const [transactions, setTransactions] = useState<Transaction[]>(() => readStoredRecords('compasso:transactions', legacyDemoTransactions))
  const [goals, setGoals] = useState<Goal[]>(() => readStoredRecords('compasso:goals', legacyDemoGoals))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('compasso:theme', theme)
  }, [theme])
  useEffect(() => { localStorage.setItem('compasso:transactions', JSON.stringify(transactions)) }, [transactions])
  useEffect(() => { localStorage.setItem('compasso:goals', JSON.stringify(goals)) }, [goals])
  useEffect(() => {
    const navigateMovements = () => setActivePage('movements')
    const navigateSettings = () => setActivePage('settings')
    window.addEventListener('compasso:navigate-movements', navigateMovements)
    window.addEventListener('compasso:navigate-settings', navigateSettings)
    return () => {
      window.removeEventListener('compasso:navigate-movements', navigateMovements)
      window.removeEventListener('compasso:navigate-settings', navigateSettings)
    }
  }, [])
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const income = transactions.filter((item) => item.type === 'Entrada').reduce((sum, item) => sum + item.amount, 0)
  const expenses = transactions.filter((item) => item.type === 'Saída').reduce((sum, item) => sum + item.amount, 0)
  const balance = income - expenses

  function addTransaction(item: Omit<Transaction, 'id'>) {
    setTransactions((current) => [{ ...item, id: crypto.randomUUID() }, ...current])
    setTransactionModal(false)
    setToast('Movimentação adicionada com sucesso.')
  }
  function addGoal(goal: Omit<Goal, 'id'>) {
    setGoals((current) => [...current, { ...goal, id: crypto.randomUUID() }])
    setGoalModal(false)
    setToast('Meta criada com sucesso.')
  }
  function deleteTransaction(id: string) {
    setTransactions((current) => current.filter((item) => item.id !== id))
    setToast('Movimentação removida.')
  }
  function exportData() {
    const data = { exportedAt: new Date().toISOString(), app: 'Compasso', transactions, goals }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `compasso-backup-${todayISO()}.json`
    link.click()
    URL.revokeObjectURL(url)
    setToast('Backup exportado.')
  }
  async function importData(file: File) {
    try {
      const parsed = JSON.parse(await file.text()) as { transactions?: Transaction[]; goals?: Goal[] }
      if (!Array.isArray(parsed.transactions) || !Array.isArray(parsed.goals)) throw new Error('Arquivo inválido')
      setTransactions(parsed.transactions)
      setGoals(parsed.goals)
      setToast('Backup importado com sucesso.')
    } catch {
      setToast('Não foi possível importar. Verifique o arquivo JSON.')
    }
  }

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={setActivePage} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <main className="main-area">
        <PageHeader page={activePage} onMenu={() => setMobileOpen(true)} onAdd={() => setTransactionModal(true)} />
        {activePage === 'overview' && <OverviewPage transactions={transactions} goals={goals} income={income} expenses={expenses} balance={balance} onGoGoals={() => setActivePage('goals')} />}
        {activePage === 'movements' && <MovementsPage transactions={transactions} onDelete={deleteTransaction} />}
        {activePage === 'planning' && <PlanningPage income={income} expenses={expenses} balance={balance} goals={goals} onGoGoals={() => setActivePage('goals')} />}
        {activePage === 'goals' && <GoalsPage goals={goals} onAddGoal={() => setGoalModal(true)} />}
        {activePage === 'simulator' && <SimulatorPage balance={balance} />}
        {activePage === 'assistant' && <AssistantPage balance={balance} />}
        {activePage === 'settings' && <SettingsPage onExport={exportData} onImport={importData} theme={theme} onThemeChange={setTheme} />}
        <footer className="main-footer"><span>© 2026 Compasso</span><span>Seu planejamento começa com um passo.</span></footer>
      </main>
      {transactionModal && <TransactionModal onClose={() => setTransactionModal(false)} onSave={addTransaction} />}
      {goalModal && <GoalModal onClose={() => setGoalModal(false)} onSave={addGoal} />}
      {toast && <div className="toast-message" role="status">{toast}</div>}
    </div>
  )
}

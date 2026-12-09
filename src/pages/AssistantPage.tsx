import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type {
  Goal,
  InstallmentDebt,
  RecurringTransaction,
  Transaction,
} from '../data/demoData'
import {
  createAssistantFinancialContext,
  getAssistantReply,
} from '../services/assistant'
import type { AssistantMessage } from '../services/assistant'
import { Icon } from '../components/Common'

type Message = AssistantMessage

function renderInlineMarkdown(content: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g
  const nodes: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = pattern.exec(content)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(content.slice(lastIndex, match.index))
    }

    const token = match[0]
    const isBold = token.startsWith('**') || token.startsWith('__')
    const isCode = token.startsWith('`')
    const text = token.slice(isBold ? 2 : 1, isBold ? -2 : -1)
    const key = `format-${match.index}`
    nodes.push(
      isBold ? (
        <strong key={key}>{text}</strong>
      ) : isCode ? (
        <code key={key}>{text}</code>
      ) : (
        <em key={key}>{text}</em>
      ),
    )
    lastIndex = pattern.lastIndex
  }

  if (lastIndex < content.length) nodes.push(content.slice(lastIndex))
  return nodes
}

function renderAssistantMarkdown(content: string): ReactNode[] {
  const lines = content.split(/\r?\n/)
  const blocks: ReactNode[] = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]
    if (!line.trim()) {
      index += 1
      continue
    }

    if (/^\s*```/.test(line)) {
      const codeLines: string[] = []
      index += 1
      while (index < lines.length && !/^\s*```/.test(lines[index])) {
        codeLines.push(lines[index])
        index += 1
      }
      if (index < lines.length) index += 1
      blocks.push(
        <pre key={`code-${blocks.length}`}>
          <code>{codeLines.join('\n')}</code>
        </pre>,
      )
      continue
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/)
    if (heading) {
      const Heading = (
        ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const
      )[heading[1].length - 1]
      blocks.push(
        <Heading key={`heading-${blocks.length}`}>
          {renderInlineMarkdown(heading[2])}
        </Heading>,
      )
      index += 1
      continue
    }

    const unorderedItem = line.match(/^\s*[-*]\s+(.+)$/)
    const orderedItem = line.match(/^\s*\d+[.)]\s+(.+)$/)
    if (unorderedItem || orderedItem) {
      const ordered = Boolean(orderedItem)
      const items: string[] = []
      while (index < lines.length) {
        const item = lines[index].match(
          ordered ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-*]\s+(.+)$/,
        )
        if (!item) break
        items.push(item[1])
        index += 1
      }
      const List = ordered ? 'ol' : 'ul'
      blocks.push(
        <List key={`list-${blocks.length}`}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInlineMarkdown(item)}</li>
          ))}
        </List>,
      )
      continue
    }

    const paragraph: string[] = []
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^\s*```/.test(lines[index]) &&
      !/^(#{1,6})\s+/.test(lines[index]) &&
      !/^\s*[-*]\s+/.test(lines[index]) &&
      !/^\s*\d+[.)]\s+/.test(lines[index])
    ) {
      paragraph.push(lines[index])
      index += 1
    }
    blocks.push(
      <p key={`paragraph-${blocks.length}`}>
        {paragraph.map((text, lineIndex) => (
          <span key={lineIndex}>
            {lineIndex > 0 && <br />}
            {renderInlineMarkdown(text)}
          </span>
        ))}
      </p>,
    )
  }

  return blocks
}

export function AssistantPage({
  transactions,
  recurringTransactions,
  installmentDebts,
  goals,
  today,
}: {
  transactions: Transaction[]
  recurringTransactions: RecurringTransaction[]
  installmentDebts: InstallmentDebt[]
  goals: Goal[]
  today: string
}) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Olá! Eu sou o Charles, o assistente financeiro do Compasso. Posso ajudar você a entender seu planejamento, avaliar possibilidades e pensar nos próximos passos.',
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const messagesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const messagesElement = messagesRef.current
    messagesElement?.scrollTo({
      top: messagesElement.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages, sending])

  async function sendMessage(value = input) {
    const question = value.trim()
    if (!question || sending) return
    const conversation = [
      ...messages.slice(1),
      { role: 'user' as const, content: question },
    ].slice(-20)
    if (conversation[0]?.role === 'assistant') conversation.shift()
    setMessages((current) => [...current, { role: 'user', content: question }])
    setInput('')
    setSending(true)
    try {
      const financialContext = createAssistantFinancialContext(
        transactions,
        recurringTransactions,
        installmentDebts,
        goals,
        today,
      )
      const reply = await getAssistantReply(conversation, financialContext)
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: reply },
      ])
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Ocorreu um erro inesperado.'
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: `Não consegui responder agora. ${errorMessage}`,
        },
      ])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className='page-content assistant-content'>
      <section className='assistant-shell panel'>
        <div className='assistant-topline'>
          <div className='assistant-identity'>
            <div className='assistant-avatar'>
              <span className='assistant-face'>●‿●</span>
            </div>
            <div>
              <strong>Assistente do Compasso</strong>
              <span>
                <i /> Pronto para ajudar no seu planejamento
              </span>
            </div>
          </div>
          <span className='assistant-local-label'>GEMINI IA</span>
        </div>
        <div className='chat-messages' ref={messagesRef} aria-live='polite'>
          {messages.map((message, index) => (
            <div
              className={`chat-row ${message.role === 'user' ? 'chat-user' : 'chat-assistant'}`}
              key={`${message.role}-${index}`}
            >
              {message.role === 'assistant' && (
                <div className='chat-mini-avatar'>C</div>
              )}
              <div className='chat-bubble'>
                {message.role === 'assistant'
                  ? renderAssistantMarkdown(message.content)
                  : message.content}
              </div>
              {message.role === 'user' && (
                <div className='chat-user-avatar' aria-hidden='true'>
                  <Icon src='/icons/user.svg' />
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className='chat-row chat-assistant'>
              <div className='chat-mini-avatar'>C</div>
              <div className='chat-bubble typing-indicator'>
                <i />
                <i />
                <i />
              </div>
            </div>
          )}
        </div>
        <div className='suggestion-area'>
          <span>SUGESTÕES DE CONVERSA</span>
          <div className='suggestion-chips'>
            <button
              type='button'
              onClick={() => void sendMessage('Qual meta devo priorizar?')}
            >
              Qual meta devo priorizar?
            </button>
            <button
              type='button'
              onClick={() =>
                void sendMessage('Posso fazer uma compra este mês?')
              }
            >
              Posso fazer uma compra?
            </button>
            <button
              type='button'
              onClick={() =>
                void sendMessage('Como posso organizar minhas economias?')
              }
            >
              Como organizar minhas economias?
            </button>
          </div>
        </div>
        <form
          className='chat-composer'
          onSubmit={(event) => {
            event.preventDefault()
            void sendMessage()
          }}
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={2000}
            placeholder='Digite sua pergunta...'
            aria-label='Digite sua pergunta'
          />
          <button
            className='send-button'
            type='submit'
            disabled={!input.trim() || sending}
            aria-label='Enviar mensagem'
          >
            <Icon src='/icons/send.svg' />
            <span>Enviar</span>
          </button>
        </form>
        <p className='assistant-disclaimer'>
          <Icon src='/icons/lock.svg' /> Para responder, um resumo das suas
          movimentações e metas é enviado ao Google Gemini. As orientações são
          apoio ao planejamento, não aconselhamento financeiro profissional.
        </p>
      </section>
    </div>
  )
}

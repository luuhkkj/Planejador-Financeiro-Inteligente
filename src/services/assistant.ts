/**
 * Resposta demonstrativa para a interface.
 * Quando o backend estiver pronto, substitua esta função por uma chamada à API local
 * (por exemplo, POST http://localhost:3000/api/assistant).
 */
export async function getAssistantReply(question: string, availableBalance: number) {
  await new Promise((resolve) => setTimeout(resolve, 450))
  const normalized = question.toLowerCase()

  if (normalized.includes('comprar') || normalized.includes('posso')) {
    return `Seu saldo disponível de referência é ${availableBalance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}. Antes de assumir uma nova compra, vale conferir se ela não compromete as despesas previstas e as metas prioritárias. Esta é uma resposta demonstrativa: a análise real será conectada ao motor financeiro do Compasso.`
  }
  if (normalized.includes('meta') || normalized.includes('prior')) {
    return 'Uma boa ordem inicial é proteger primeiro as despesas essenciais e a reserva de emergência. Depois, distribua o valor restante entre as metas considerando prioridade, prazo e quanto já foi acumulado. O sistema deverá calcular a viabilidade antes de recomendar mudanças.'
  }
  return 'Posso ajudar a interpretar seu planejamento, comparar cenários e pensar em prioridades. Nesta versão, as respostas são ilustrativas; quando a API estiver conectada, vou usar os dados calculados pelo sistema para gerar orientações personalizadas.'
}

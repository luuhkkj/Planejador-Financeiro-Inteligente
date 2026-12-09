# Planejador Financeiro Inteligente

Um sistema de planejamento financeiro pessoal desenvolvido para ajudar no controle de receitas, despesas, dívidas e metas financeiras. A aplicação analisa os dados informados pelo usuário e cria um planejamento para ajudar a organizar o dinheiro e alcançar objetivos.

## Sobre o projeto

O Planejador Financeiro Inteligente tem como objetivo facilitar a organização financeira pessoal.

Com base na renda, nos gastos e nas metas cadastradas, o sistema calcula quanto dinheiro sobra e sugere como distribuí-lo de maneira estratégica.

A proposta é permitir que o usuário tenha uma visão clara da própria situação financeira e consiga tomar decisões mais conscientes.

**O projeto foi pensado para funcionar localmente no computador**, sem necessidade de hospedar o site ou conectar contas bancárias.

## Funcionalidades

- **Rendas:** área separada para entradas mensais e extras, com fontes identificadas como emprego, freelancer ou 13º. Rendas podem ser recorrentes ou lançadas uma única vez.
- **Movimentações:** área para registrar e acompanhar despesas fixas e variáveis, sem misturá-las com as entradas.
- **Recorrências fixas:** repita rendas e despesas mensalmente, acompanhe o próximo recebimento/pagamento e encerre a recorrência quando precisar. Rendas fixas podem ser cadastradas sem dia de recebimento e entram no planejamento do mês independentemente da data; despesas fixas mantêm a data prevista. A confirmação de recebimento ou pagamento é vinculada ao mês selecionado, atualiza o saldo realizado, sai das pendências e fica sinalizada no item. A marcação pode ser desfeita sem encerrar a recorrência.
- **Serviços de assinatura:** categoria dedicada para identificar serviços recorrentes.
- **Parcelamentos e dívidas:** acompanhe parcelas pagas e futuras, edite os dados do parcelamento, registre pagamentos, quite o saldo antecipadamente e inclua apenas parcelas ainda não pagas na previsão mensal.
- **Metas financeiras:** crie e edite objetivos com valores, prioridades e prazos; registre aportes e acompanhe o histórico sem perder os registros ao editar a meta.
- **Planejamento automático:** calcula o resultado mensal como rendas previstas menos despesas previstas, incluindo recorrências não confirmadas e parcelas ainda não pagas. Exibe à parte o saldo realizado (recebido menos pago e aportado às metas) e os valores recebidos, pagos e pendentes; aportes em metas são mostrados separadamente do resultado planejado.
- **Simulador financeiro:** análise de cenários e mudanças no orçamento.
- **Edição de lançamentos:** edite ou exclua movimentações sem encerrar por engano a regra de recorrência relacionada.
- **Preferências locais:** tema e última seção visitada são lembrados ao atualizar a página, sem criar perfil ou login.
- **Dashboard:** visualização das rendas e despesas previstas, resultado planejado, valores realizados e progresso das metas. O resultado planejado não representa o saldo bancário disponível.
- **Assistente com IA:** análise dos dados cadastrados e sugestões para ajudar nas decisões financeiras.

## Inteligência Artificial

O assistente financeiro é integrado ao Google Gemini e pode analisar as movimentações, despesas recorrentes e metas cadastradas para responder perguntas e sugerir próximos passos para o planejamento.

Exemplos de perguntas que poderão ser feitas:

- Consigo comprar algo de R$ 200 este mês?
- Quanto preciso guardar para atingir minha meta?
- É possível antecipar minhas parcelas?
- O que acontece se meus gastos aumentarem?
- Em quanto tempo consigo alcançar determinado objetivo?

A IA é um apoio para análise e recomendações, não substitui aconselhamento financeiro profissional. Os valores considerados vêm dos registros do usuário no Compasso, incluindo previsões de despesas fixas e parcelas. Para responder, um resumo desses dados é enviado ao Google Gemini; não inclua informações pessoais ou bancárias nas descrições.

A integração é opcional e requer conexão com a internet e uma chave da API do Gemini. O Google AI Studio oferece acesso gratuito sujeito a limites e disponibilidade do serviço.

## Tecnologias utilizadas

| Tecnologia | Finalidade |
|---|---|
| HTML5 | Estrutura da aplicação |
| CSS3 | Estilização |
| React | Construção da interface |
| TypeScript | Tipagem e organização do código |
| Vite | Desenvolvimento e compilação |
| Node.js | Servidor local e integração da API |
| Web Storage | Persistência financeira no navegador (`localStorage`) |
| SVG e CSS | Gráficos e visualizações |
| Google Gemini API | Assistente de inteligência artificial |

## Arquitetura do projeto

O Compasso funciona localmente e possui duas partes:

**Frontend**
- Interface, cálculos, gráficos e gerenciamento dos dados financeiros.
- Os dados ficam no `localStorage` do navegador e podem ser exportados em backup.

**Servidor Node.js**
- Serve a aplicação e disponibiliza uma rota local para a integração opcional com o Gemini.
- Não usa Express ou SQLite. Apenas o resumo enviado ao assistente sai do navegador para o Google Gemini.

## Execução local

A aplicação foi planejada para funcionar localmente, acessível pelo navegador através do endereço `localhost`.

Instale as dependências:

```bash
npm install
```

O assistente é opcional. Para ativá-lo, crie um arquivo `.env` na raiz do projeto e adicione sua chave criada no [Google AI Studio](https://aistudio.google.com/apikey):

```env
GEMINI_API_KEY=sua_chave
```

Inicie o servidor local:

```bash
npm run dev
```

Abra o endereço apresentado no terminal (por padrão `http://localhost:5173`). A aplicação também funciona sem configurar a chave, exceto pelo assistente. Para iniciar a versão compilada, execute `npm run build` e depois `npm start`.

## Privacidade e armazenamento

- Os dados financeiros são armazenados localmente no `localStorage` do navegador; exporte backups para preservar ou transferir seus dados.
- Ao usar o assistente, um resumo das movimentações recentes, recorrências, parcelas, metas e previsões é enviado ao Google Gemini para gerar a resposta.
- Não haverá conexão automática com bancos ou cartões.
- O usuário será responsável por inserir suas próprias informações.
- Chaves de API e informações sensíveis deverão permanecer fora do repositório.

## Status do projeto

**Em desenvolvimento**

Este projeto está em fase de planejamento e desenvolvimento. Novas funcionalidades serão implementadas gradualmente.

## Objetivo futuro

Construir uma ferramenta que ajude as pessoas a compreender melhor sua situação financeira, organizar seus gastos, planejar objetivos e tomar decisões com mais segurança.

---

Desenvolvido como projeto pessoal de estudo e desenvolvimento de software.

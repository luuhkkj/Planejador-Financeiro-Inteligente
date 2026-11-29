# Planejador Financeiro Inteligente

Um sistema de planejamento financeiro pessoal desenvolvido para ajudar no controle de receitas, despesas, dívidas e metas financeiras. A aplicação analisa os dados informados pelo usuário e cria um planejamento para ajudar a organizar o dinheiro e alcançar objetivos.

## Sobre o projeto

O Planejador Financeiro Inteligente tem como objetivo facilitar a organização financeira pessoal.

Com base na renda, nos gastos e nas metas cadastradas, o sistema calcula quanto dinheiro sobra e sugere como distribuí-lo de maneira estratégica.

A proposta é permitir que o usuário tenha uma visão clara da própria situação financeira e consiga tomar decisões mais conscientes.

**O projeto foi pensado para funcionar localmente no computador**, sem necessidade de hospedar o site ou conectar contas bancárias.

## Funcionalidades

- **Controle de receitas:** cadastro de salário e rendas extras.
- **Controle de despesas:** registro de gastos fixos e variáveis.
- **Gerenciamento de dívidas:** acompanhamento de parcelas e compromissos financeiros.
- **Metas financeiras:** criação de objetivos com valores, prioridades e prazos.
- **Planejamento automático:** cálculo do dinheiro disponível e sugestão de distribuição.
- **Simulador financeiro:** análise de cenários e mudanças no orçamento.
- **Dashboard:** visualização de receitas, despesas, saldo e progresso das metas.
- **Assistente com IA:** análise dos dados cadastrados e sugestões para ajudar nas decisões financeiras.

## Inteligência Artificial

O projeto contará com um assistente de inteligência artificial capaz de analisar as informações financeiras cadastradas pelo próprio usuário.

Exemplos de perguntas que poderão ser feitas:

- Consigo comprar algo de R$ 200 este mês?
- Quanto preciso guardar para atingir minha meta?
- É possível antecipar minhas parcelas?
- O que acontece se meus gastos aumentarem?
- Em quanto tempo consigo alcançar determinado objetivo?

A IA será utilizada como apoio na análise e nas recomendações. Os cálculos financeiros principais serão realizados pelo próprio sistema, garantindo maior controle e consistência.

A integração com a IA será opcional e poderá exigir conexão com a internet.

## Tecnologias utilizadas

| Tecnologia | Finalidade |
|---|---|
| HTML5 | Estrutura da aplicação |
| CSS3 | Estilização |
| React | Construção da interface |
| TypeScript | Tipagem e organização do código |
| Vite | Ambiente de desenvolvimento |
| Node.js | Execução do backend |
| Express | Criação da API local |
| SQLite | Armazenamento dos dados |
| Recharts | Criação de gráficos |
| OpenAI API | Assistente de inteligência artificial |

## Arquitetura do projeto

A aplicação será dividida em duas partes principais:

**Frontend**
- Interface visual.
- Cadastro e edição de informações.
- Dashboard e gráficos.
- Visualização das metas financeiras.

**Backend**
- Processamento dos dados.
- Cálculos financeiros.
- Comunicação com o banco de dados.
- Integração opcional com a inteligência artificial.

**Banco de dados**

Será utilizado o SQLite, armazenando as informações em um arquivo local no próprio computador.

## Execução local

A aplicação foi planejada para funcionar localmente, acessível pelo navegador através do endereço `localhost`.

Após a instalação das dependências e configuração do ambiente, o usuário poderá iniciar o frontend e o backend em sua própria máquina.

> As instruções completas de instalação e execução serão adicionadas conforme o desenvolvimento do projeto avançar.

## Privacidade e armazenamento

- Os dados financeiros serão armazenados localmente.
- Não haverá conexão automática com bancos ou cartões.
- O usuário será responsável por inserir suas próprias informações.
- O banco de dados pessoal não deverá ser enviado ao GitHub.
- Chaves de API e informações sensíveis deverão permanecer fora do repositório.

## Status do projeto

**Em desenvolvimento**

Este projeto está em fase de planejamento e desenvolvimento. Novas funcionalidades serão implementadas gradualmente.

## Objetivo futuro

Construir uma ferramenta que ajude as pessoas a compreender melhor sua situação financeira, organizar seus gastos, planejar objetivos e tomar decisões com mais segurança.

---

Desenvolvido como projeto pessoal de estudo e desenvolvimento de software.

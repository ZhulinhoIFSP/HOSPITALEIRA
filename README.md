# Agenda Clínica

MVP acadêmico para gerenciamento de pacientes, médicos e agendamentos de consultas. O projeto é dividido em duas aplicações: uma interface web em Next.js e uma API em NestJS.

## Funcionalidades

- Cadastro, consulta, edição e exclusão de pacientes.
- Cadastro, consulta, edição e exclusão de médicos.
- Criação e gerenciamento de consultas.
- Controle do ciclo de vida da consulta por uma Máquina de Estados Finita (FSM).
- Registro de auditoria das transições de estado.
- Validações de perfil de usuário (RBAC), prontuário obrigatório e justificativa de cancelamento.
- Controle de concorrência por versão, políticas de SLA e ações compensatórias de rollback.

## Tecnologias

- **Frontend:** Next.js, React, TypeScript e Tailwind CSS.
- **Backend:** NestJS e TypeScript.
- **Persistência atual:** repositórios em memória com dados iniciais de demonstração.
- **Configuração adicional:** Prisma está presente no projeto do servidor.

## Estrutura do projeto

```text
.
├── ppw_client/   # Aplicação web Next.js
└── ppw_server/   # API NestJS e regras de negócio
```

## Diagrama Entidade-Relacionamento (DER)

O DER lógico abaixo foi elaborado a partir das entidades e dos repositórios presentes no código.

```mermaid
erDiagram
    PACIENTE ||--o{ CONSULTA : agenda
    MEDICO ||--o{ CONSULTA : atende
    CONSULTA ||--o{ HISTORICO_CONSULTA : possui

    PACIENTE {
        int id PK
        string nome
        string email "opcional"
        string telefone "opcional"
        string cpf "opcional"
    }

    MEDICO {
        int id PK
        string nome
        string especialidade
        string crm "opcional"
        string telefone "opcional"
    }

    CONSULTA {
        int id PK
        int pacienteId FK
        int medicoId FK
        string data
        string horario
        string status
        datetime createdAt
        datetime updatedAt
        string prontuario "opcional"
        string diagnostico "opcional"
        string prescricao "opcional"
        string motivoCancelamento "opcional"
        int version
        int salaId "opcional"
        datetime dataCheckIn "opcional"
        datetime limiteConfirmacaoAt "opcional"
        boolean slaEstourado
        string alertaEscalonamento "opcional"
        string prioridade
        string[] compensacoesExecutadas "opcional"
    }

    HISTORICO_CONSULTA {
        int id PK
        int consultaId FK
        string estadoAnterior
        string novoEstado
        int autorId
        string autorRole
        string justificativa
        datetime timestamp
        int versao
        json detalhes "opcional"
    }
```

### Cardinalidades

- **Paciente 1 : N Consulta:** um paciente pode ter nenhuma ou várias consultas; cada consulta está associada a um único paciente.
- **Médico 1 : N Consulta:** um médico pode atender nenhuma ou várias consultas; cada consulta está associada a um único médico.
- **Consulta 1 : N Histórico da Consulta:** uma consulta pode possuir nenhum ou vários registros de auditoria; cada registro de histórico pertence a uma única consulta.

### Observações sobre o modelo

- `pacienteId`, `medicoId` e `consultaId` representam as chaves estrangeiras do modelo lógico.
- `salaId` aparece como atributo opcional de `Consulta`, mas o material analisado não contém uma entidade `Sala`.
- `autorId` e `autorRole` identificam o autor da ação no histórico. Não existe uma entidade `Usuario` no conjunto de entidades enviado; por isso, `autorId` não foi representado como chave estrangeira.
- Os estados possíveis de uma consulta são `AGENDADA`, `CONFIRMADA`, `CHECK_IN`, `EM_ATENDIMENTO`, `REALIZADA` e `CANCELADA`.
- O DER representa o modelo lógico das entidades do domínio. No código enviado, os repositórios ativos são implementados em memória; portanto, o diagrama não deve ser interpretado como prova de que essas tabelas já estejam criadas em um banco relacional.

## Diagrama simplificado de estados da consulta

O diagrama abaixo resume as transições permitidas pela máquina de estados implementada no backend.

```mermaid
stateDiagram-v2
    [*] --> AGENDADA : criação da consulta

    AGENDADA --> CONFIRMADA : CONFIRMAR
    CONFIRMADA --> CHECK_IN : CHECK_IN
    CHECK_IN --> EM_ATENDIMENTO : INICIAR_ATENDIMENTO
    EM_ATENDIMENTO --> REALIZADA : CONCLUIR

    AGENDADA --> CANCELADA : CANCELAR
    CONFIRMADA --> CANCELADA : CANCELAR
    CHECK_IN --> CANCELADA : CANCELAR
    EM_ATENDIMENTO --> CANCELADA : CANCELAR

    REALIZADA --> [*]
    CANCELADA --> [*]
```

### Regras importantes das transições

- **Confirmar:** permitido aos perfis `PACIENTE`, `RECEPCIONISTA` e `ADMIN`.
- **Check-in:** permitido aos perfis `RECEPCIONISTA` e `ADMIN`.
- **Iniciar atendimento:** permitido aos perfis `MEDICO` e `ADMIN`.
- **Concluir:** permitido aos perfis `MEDICO` e `ADMIN`; exige prontuário com pelo menos 5 caracteres e diagnóstico preenchido.
- **Cancelar:** exige justificativa com pelo menos 5 caracteres. O paciente só pode cancelar enquanto a consulta estiver `AGENDADA` ou `CONFIRMADA`; nos estados seguintes, o cancelamento deve ser realizado por recepção, médico ou administrador.
- `REALIZADA` e `CANCELADA` são estados finais, sem novas transições previstas.

Cada ação de transição executada pelo caso de uso específico gera um registro em `HISTORICO_CONSULTA`, contendo o estado anterior, o novo estado, o autor, a justificativa, a versão e detalhes complementares.

## Executar o ambiente localmente

### Pré-requisitos

- Node.js e npm instalados.
- Acesso ao terminal (PowerShell, Prompt de Comando ou terminal do VS Code).

### 1. Iniciar o backend

Abra um terminal na pasta do projeto e execute:

```bash
cd ppw_server
npm install
npm run start:dev
```

A API NestJS fica disponível em:

```text
http://localhost:8000
```

### 2. Iniciar o frontend

Abra **outro terminal** na pasta raiz do projeto e execute:

```bash
cd ppw_client
npm install
npm run dev
```

A aplicação web fica disponível em:

```text
http://localhost:3000
```

O frontend está configurado para consumir a API em `http://localhost:8000`. Por isso, mantenha o backend em execução enquanto utiliza a interface.

> **Nota sobre os comandos:** os arquivos `package.json` e os lockfiles não fizeram parte do material disponibilizado para esta documentação. Os comandos acima seguem os scripts convencionais de projetos NestJS (`start:dev`) e Next.js (`dev`). Confira os scripts existentes em cada `package.json` com `npm run` caso os nomes estejam diferentes no repositório.

### Banco de dados e Docker

No material analisado, não foram encontrados `Dockerfile`, `docker-compose.yml`, arquivo `schema.prisma` nem migrations do Prisma. Além disso, o módulo de repositórios registra implementações `InMemory` para pacientes, médicos, consultas e histórico.

Assim, a execução documentada acima não depende de subir um banco PostgreSQL via Docker. Os dados de demonstração são carregados pelos repositórios em memória e alterações feitas durante a execução não são persistidas após reiniciar o backend. A configuração Prisma existente indica uma integração prevista ou auxiliar, mas não é suficiente, por si só, para documentar uma inicialização de banco com segurança.

## Portas utilizadas

| Serviço | Endereço |
|---|---|
| Frontend (Next.js) | `http://localhost:3000` |
| Backend (NestJS API) | `http://localhost:3333` |
| Monitoramento de Erros (GlitchTip) | `http://localhost:8000` (Docker / WSL 2) |

---

## Monitoramento e Tratamento de Erros com GlitchTip (Next.js App Router)

Esta seção documenta a implementação de observabilidade, captura e tratamento de falhas utilizando **Next.js (App Router) + SDK oficial do Sentry configurado para o GlitchTip**, executado localmente via Docker no WSL 2.

### 1. Arquitetura da Integração e Infraestrutura Docker

- **GlitchTip:** Plataforma *open-source* de rastreamento de erros compatível com a API e protocolo do Sentry.
- **Docker Compose:** Arquivo `docker-compose.yml` (disponível na raiz e em `infra/docker-compose.yml`) com os serviços mínimos: **PostgreSQL 18**, **Redis (Valkey 9)** e **Web / Worker (GlitchTip 6)**.
- **Comandos para Inicialização no WSL 2 / Linux:**
  ```bash
  # 1. Navegue até a pasta com o docker-compose.yml
  cd infra   # ou na raiz do projeto

  # 2. Inicie os containers em background
  docker compose up -d

  # 3. Execute as migrações do Django (apenas no primeiro setup)
  docker compose exec web ./manage.py migrate
  ```
- **SDK Oficial:** Pacote `@sentry/nextjs` instalado no `ppw_client`, responsável pela instrumentação automática e manual tanto no lado cliente (*browser*) quanto no servidor (*Node.js / Edge runtime*).
- **Isolamento de Credenciais:** A DSN (*Data Source Name*) do projeto é injetada estritamente através de variáveis de ambiente (`.env.local`), mantendo o repositório seguro sem credenciais expostas no código fonte.

### 2. Configuração de Variáveis de Ambiente

Crie ou edite o arquivo `ppw_client/.env.local` com a DSN do seu projeto no GlitchTip:

```env
# GlitchTip DSN (Configuração do SDK Sentry para instância local)
NEXT_PUBLIC_GLITCHTIP_DSN="http://466ff3ff6cf24c2bbd346a17f17863d6@localhost:8000/1"
NEXT_PUBLIC_SENTRY_DSN="http://466ff3ff6cf24c2bbd346a17f17863d6@localhost:8000/1"
SENTRY_DSN="http://466ff3ff6cf24c2bbd346a17f17863d6@localhost:8000/1"
```

O arquivo de exemplo `ppw_client/.env.example` serve como template para novas instalações.

### 3. Estrutura de Arquivos Criados e Modificados

- `ppw_client/src/app/error.tsx`: *Error Boundary* client-side (`'use client'`). Captura erros de renderização, exibe interface temática hospitalar contextualizada com ícones da Lucide React, envia a exceção para o GlitchTip via `Sentry.captureException` e oferece botão **"Tentar novamente"** acionando `reset()`.
- `ppw_client/src/app/global-error.tsx`: *Error Boundary* raiz (`'use client'`) contendo as tags obrigatórias `<html>` e `<body>`. Captura exceções catastróficas ocorridas no layout principal e despacha para o GlitchTip.
- `ppw_client/src/app/testes-erros/page.tsx`: Painel interativo com 3 cenários de disparos controlados de falhas para demonstração acadêmica.
- `ppw_client/src/components/monitoring/sentry-init.tsx`: Inicializador seguro do Sentry montado no `layout.tsx`.
- `ppw_client/src/instrumentation.ts`: Registro dos manipuladores de runtime (`register` e `onRequestError`) do Next.js.
- `ppw_client/sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`: Inicialização modular dos ambientes de execução.
- `ppw_client/next.config.ts`: Envolvido com `withSentryConfig` da biblioteca oficial.
- `ppw_client/src/components/layout/sidebar.tsx`: Link de acesso direto ao **Painel de Erros (GlitchTip)** no menu lateral.

### 4. Cenários de Testes Implementados

No painel `/testes-erros`, foram implementados três disparadores intencionais de teste:

1. **Teste 1 — Erro de Renderização Client-Side:**
   - **Gatilho:** `throw new Error("Falha ao processar formulário no client")`.
   - **Comportamento:** Aciona imediatamente o `error.tsx`, exibe a tela amigável *"Interrupção no Atendimento Clínico"*, despacha o evento ao GlitchTip com tags de origem e permite testar a recuperação pelo botão `reset()`.
2. **Teste 2 — Erro em Operação Assíncrona / Servidor:**
   - **Gatilho:** Simulação controlada de *timeout* assíncrono em serviço de consulta de leitos hospitalares (`HospitalBedManagementService`).
   - **Comportamento:** Captura assíncrona do erro, despacho para o GlitchTip com tags de camada (`assincrono`) e tempo decorrido nos metadados.
3. **Teste 3 — Violação de Regra de Negócio Clínica (FSM):**
   - **Gatilho:** Tentativa de transição de estado ilegal da consulta diretamente para `REALIZADA` sem laudo médico e sem diagnóstico.
   - **Comportamento:** Encaminhamento ao GlitchTip com severidade `alta`, módulo `consultas_fsm`, regra violada `ProntuarioObrigatorioGuard`, e metadados de auditoria (CRM, ID da consulta, estados anterior e tentado).

### 5. Validação no GlitchTip Local

A instância do GlitchTip roda localmente no Docker sob o WSL 2 na porta `8000`:
- **URL do Painel:** `http://localhost:8000` (ou `http://localhost:8000/zhulinho/issues`)
- **Organização:** `zhulinho` | **Projeto:** `hospitaleira`
- **Validação de Eventos:** Cada evento recebido no dashboard apresenta:
  - **Título e Mensagem:** Exceção com descrição legível.
  - **Stack Trace Completo:** Rastreamento linha a linha do arquivo e função de origem.
  - **Ambiente de Execução:** Sistema Operacional (Windows), Navegador, Versão do SDK e release.
  - **Metadados Extras e Tags:** Tags categorizadas (`cenario`, `modulo`, `regraViolada`, `severidade`) e dicionário extra de auditoria.

### 6. Roteiro Passo a Passo para Demonstração ao Professor

Para demonstrar a solução funcionando na prática:

1. **Subir a Aplicação:**
   - No terminal, inicie o frontend: `cd ppw_client && npm run start -p 3000` (ou `npm run dev`).
   - Certifique-se de que o container do GlitchTip está rodando (`docker ps` deve mostrar `glitchtip-web-1` na porta 8000).
2. **Navegar até o Painel:**
   - Abra `http://localhost:3000` no navegador.
   - No menu lateral esquerdo, clique em **"Painel de Erros (GlitchTip)"** (rota `/testes-erros`).
3. **Executar o Teste 1 (Client-side):**
   - Clique em **"Disparar Erro Client"**.
   - Mostre ao professor a tela de falha temática do hospital (`error.tsx`), contendo o detalhe do erro e a mensagem de contingência.
   - Clique em **"Tentar novamente"** (`reset()`) para demonstrar a recuperação imediata da interface.
4. **Executar o Teste 2 (Assíncrono):**
   - Clique em **"Simular Falha Assíncrona"** e aponte a mensagem de confirmação de envio.
5. **Executar o Teste 3 (Regra Clínica):**
   - Clique em **"Violação Regra Clínica"** para despachar a falha da FSM com os metadados do prontuário.
6. **Conferir no Dashboard do GlitchTip:**
   - Abra `http://localhost:8000/zhulinho/issues` no navegador.
   - Mostre a listagem com os 3 testes recebidos em tempo real.
   - Clique na issue **"Error: Violação de Regra Clínica..."** para exibir o detalhe:
     - Mostre o **Stack Trace** indicando a linha exata da exceção.
     - Mostre as **Tags** personalizadas (`regraViolada: ProntuarioObrigatorioGuard`, `modulo: consultas_fsm`, `severidade: alta`).
     - Mostre os **Metadados Extras** (`consultaId: 1042`, `medicoCrm: SP-123456`, etc.).

### 7. Evidências Registradas na Pasta `docs/`

As seguintes capturas de tela reais foram geradas e arquivadas na pasta `docs/`:

- `docs/evidencia-1-error-boundary.png` (ou `docs/evidencia-1.png`): Exibe o `error.tsx` em ação no navegador Next.js com o design do sistema hospitalar.
- `docs/evidencia-2-glitchtip-dashboard.png` (ou `docs/evidencia-2.png`): Exibe o painel do GlitchTip com as Issues capturadas e contagem de eventos.
- `docs/evidencia-3-glitchtip-stacktrace.png` (ou `docs/evidencia-3.png`): Exibe a visualização detalhada da Issue no GlitchTip com stack trace, ambiente e tags clínicas.
- `docs/evidencia-3-stacktrace-frames.png`: Exibe a rolagem expandida das linhas e frames do código rastreado pelo GlitchTip.

---

## Refatoração para CQRS (Command Query Responsibility Segregation)

O módulo principal de **Consultas** (`ppw_server/src/modules/consultas/`) foi refatorado para o padrão **CQRS**, segregando fisicamente e logicamente as operações de alteração de estado (**Commands**) das operações de consulta e projeção de dados (**Queries**), além de alinhar o frontend Next.js (`ppw_client`) para consumir contratos estritamente segregados.

### 1. Divisão Física do Módulo (`src/modules/consultas/`)

Os antigos casos de uso CRUD genéricos (`application/use-cases/consultas/`) e o controller legado (`presentation/controllers/consultas.controller.ts`) foram removidos e substituídos pela seguinte organização por intenção de uso:

```text
ppw_server/src/modules/consultas/
├── commands/                                   # Lado de Escrita (alteração de estado)
│   ├── agendar-consulta.command.ts
│   ├── agendar-consulta.handler.ts             # Valida conflitos com AsyncLock; retorna { id }
│   ├── remarcar-consulta.command.ts
│   ├── remarcar-consulta.handler.ts            # Valida OCC e proíbe alteração direta de status; retorna { id }
│   ├── confirmar-consulta.command.ts
│   ├── confirmar-consulta.handler.ts           # Transição FSM -> CONFIRMADA + Audit Log ACID; retorna { id }
│   ├── check-in-consulta.command.ts
│   ├── check-in-consulta.handler.ts            # Transição FSM -> CHECK_IN + registro temporal; retorna { id }
│   ├── iniciar-atendimento-consulta.command.ts
│   ├── iniciar-atendimento-consulta.handler.ts # Transição FSM -> EM_ATENDIMENTO (RBAC Médico); retorna { id }
│   ├── concluir-consulta.command.ts
│   ├── concluir-consulta.handler.ts            # Exige prontuário/diagnóstico; retorna { id }
│   ├── cancelar-consulta.command.ts
│   ├── cancelar-consulta.handler.ts            # Executa RollbackManager (compensações); retorna { id }
│   ├── excluir-consulta.command.ts
│   ├── excluir-consulta.handler.ts             # Exclusão física; retorna void (HTTP 204)
│   ├── processar-sla-consultas.command.ts
│   ├── processar-sla-consultas.handler.ts
│   ├── sincronizar-consultas.command.ts
│   └── sincronizar-consultas.handler.ts
├── queries/                                    # Lado de Leitura (side-effect free)
│   ├── list-consultas-summary.query.ts
│   ├── list-consultas-summary.handler.ts       # Projeção achatada com joins de Paciente/Médico
│   ├── get-consulta-by-id.query.ts
│   ├── get-consulta-by-id.handler.ts           # Projeção detalhada com dados clínicos e cadastrais
│   ├── get-historico-consulta.query.ts
│   ├── get-historico-consulta.handler.ts       # Projeção da trilha de auditoria
│   ├── get-acoes-disponiveis.query.ts
│   └── get-acoes-disponiveis.handler.ts        # Ações válidas na FSM para o perfil consultado
├── dtos/
│   └── consulta-read.dto.ts                    # Read Models (ConsultaSummaryDto, ConsultaDetailReadDto, etc.)
├── controllers/
│   └── consultas.controller.ts                 # Controller segregado despachando Commands e Queries
└── consultas.module.ts
```

### 2. Regras Aplicadas

- **Commands (Escrita):**
  - Nomeados explicitamente pela intenção de negócio (`AgendarConsultaCommand`, `ConfirmarConsultaCommand`, `CheckInConsultaCommand`, `IniciarAtendimentoConsultaCommand`, `ConcluirConsultaCommand`, `CancelarConsultaCommand`, `RemarcarConsultaCommand`, `ExcluirConsultaCommand`).
  - Validam invariantes de domínio (FSM, RBAC, Guardas de Transição, AsyncLock e Controle de Concorrência Otimista - OCC) e executam mutações em transação ACID.
  - **Retorno estrito:** retornam exclusivamente `{ id: number }` ou `void`, nunca o objeto completo recém-salvo.
- **Queries (Leitura):**
  - Estritamente livres de efeitos colaterais (*side-effect free*): não alteram estado, não aplicam regras de escrita e não disparam compensações.
  - Retornam **Read Models** (`ConsultaSummaryDto`, `ConsultaDetailReadDto`, `HistoricoConsultaReadDto`) já projetados com nomes resolvidos de paciente/médico, especialidade e alertas de SLA para consumo direto pelo Next.js (`ppw_client/src/lib/api.ts`).

### 3. Diagrama de Fluxo CQRS (Command vs. Query)

```mermaid
flowchart LR
    UI["Frontend Next.js (ppw_client)"]

    subgraph Escrita["Caminho de Escrita (Command)"]
        direction TB
        C_REQ["POST / PATCH / DELETE /consultas"]
        C_CTRL["ConsultasController"]
        CMD["Command DTO (ex: ConfirmarConsultaCommand)"]
        C_HND["Command Handler (ConfirmarConsultaHandler)"]
        DOM["FSM + Guards + OCC / AsyncLock + ACID Tx"]
        REPO_W["Repositórios (Consulta + Histórico)"]
        C_RES["Retorno estrito: { id } ou void"]

        C_REQ --> C_CTRL --> CMD --> C_HND --> DOM --> REPO_W --> C_RES
    end

    subgraph Leitura["Caminho de Leitura (Query)"]
        direction TB
        Q_REQ["GET /consultas ou GET /consultas/:id"]
        Q_CTRL["ConsultasController"]
        QRY["Query Params (ex: ListConsultasSummaryQuery)"]
        Q_HND["Query Handler (side-effect free)"]
        REPO_R["Repositórios (Consulta + Paciente + Médico)"]
        DTO["Read Model DTO (ConsultaSummaryDto / DetailReadDto)"]

        Q_REQ --> Q_CTRL --> QRY --> Q_HND --> REPO_R --> DTO
    end

    UI -->|"Mutação"| C_REQ
    C_RES -->|"Dispara Query para atualizar UI"| Q_REQ
    UI -->|"Consulta"| Q_REQ
    DTO -->|"Projeção pronta para tela"| UI
```

---

## Observação

Este README descreve a estrutura e o comportamento identificados no código disponibilizado. Caso o projeto receba uma implementação de persistência relacional, recomenda-se atualizar o DER para refletir o `schema.prisma` ou o esquema físico efetivamente utilizado.

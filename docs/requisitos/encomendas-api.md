# Contrato da API de Encomendas (UC14–UC19)

O módulo de encomendas permite organizar pedidos futuros do negócio ativo, acompanhar o andamento da preparação, editar o combinado, concluir a encomenda vinculando-a a uma única venda e cancelar pedidos preservando o histórico e eventuais sinais informados.

Todas as rotas exigem autenticação (`Authorization: Bearer <accessToken>`) e uma conta ativa selecionada na sessão (`RT01`). Todas as respostas retornam `Cache-Control: no-store`.

---

## Visão geral das rotas

| Caso de Uso | Método e Rota | Cabeçalho `Idempotency-Key` | Status de Sucesso |
|---|---|---|---|
| **UC14** — Cadastrar encomenda | `POST /api/encomendas` | Opcional (ou `operacaoId` no corpo) | `201 Created` (+ `Location`) |
| **UC15** — Listar encomendas e entregas pendentes | `GET /api/encomendas` | — | `200 OK` |
| **UC15** — Detalhar encomenda | `GET /api/encomendas/{id}` | — | `200 OK` |
| **UC16** — Editar encomenda | `PUT /api/encomendas/{id}` | Opcional (recomendado) | `200 OK` |
| **UC17** — Atualizar andamento | `PATCH /api/encomendas/{id}/situacao` (também aceita `PUT`/`POST`) | Obrigatório | `200 OK` |
| **UC18** — Concluir encomenda e vincular venda | `POST /api/encomendas/{id}/concluir` (ou `/conclusao`) | Obrigatório | `200 OK` |
| **UC19** — Cancelar encomenda | `POST /api/encomendas/{id}/cancelar` (ou `/cancelamento`) | Obrigatório | `200 OK` |

---

## Máquina de estados operacionais e separação de rotas (D04)

Estados possíveis (`SituacaoEncomenda`):
- `ABERTA` (estado inicial no cadastro)
- `EM_PREPARACAO`
- `PRONTA`
- `ENTREGUE` (atingido exclusivamente pelo **UC18** ao concluir e vincular venda)
- `CANCELADA` (atingido exclusivamente pelo **UC19** ao cancelar encomenda)

### Quais transições usam cada rota

Para garantir a integridade transacional com vendas (`UC18`) e a confirmação explícita com motivo no cancelamento (`UC19`), a API separa as transições de **andamento da preparação** das operações de **conclusão** e **cancelamento**:

| Situação Atual | `proximasSituacoesPermitidas` (rota `PATCH /api/encomendas/{id}/situacao` — UC17) | `acoesDisponiveis` na encomenda | Rotas correspondentes às ações disponíveis |
|---|---|---|---|
| `ABERTA` | `["EM_PREPARACAO"]` | `["EDITAR", "ATUALIZAR_SITUACAO", "CONCLUIR", "CANCELAR"]` | `PUT /{id}` (UC16), `PATCH /{id}/situacao` (UC17), `POST /{id}/concluir` (UC18), `POST /{id}/cancelar` (UC19) |
| `EM_PREPARACAO` | `["PRONTA"]` | `["EDITAR", "ATUALIZAR_SITUACAO", "CONCLUIR", "CANCELAR"]` | `PUT /{id}` (UC16), `PATCH /{id}/situacao` (UC17), `POST /{id}/concluir` (UC18), `POST /{id}/cancelar` (UC19) |
| `PRONTA` | `[]` *(andamento de preparo concluído)* | `["EDITAR", "CONCLUIR", "CANCELAR"]` | `PUT /{id}` (UC16), `POST /{id}/concluir` (UC18), `POST /{id}/cancelar` (UC19) |
| `ENTREGUE` | `[]` | `[]` | Estado final (vinculado a `vendaGeradaId`) |
| `CANCELADA` | `[]` | `[]` | Estado final |

- **Rota de andamento (`PATCH /api/encomendas/{id}/situacao` — UC17):** aceita exclusivamente a progressão sequencial de preparo `ABERTA -> EM_PREPARACAO` e `EM_PREPARACAO -> PRONTA`. Enviar `PRONTA` a partir de `ABERTA` (pulo), regressões (`EM_PREPARACAO -> ABERTA`), `ENTREGUE` ou `CANCELADA` nesta rota retorna `409 Conflict`.
- **Rota de conclusão (`POST /api/encomendas/{id}/concluir` — UC18):** transiciona uma encomenda ativa (`ABERTA`, `EM_PREPARACAO` ou `PRONTA`) para `ENTREGUE` na mesma transação em que registra/vincula a única `Venda` correspondente.
- **Rota de cancelamento (`POST /api/encomendas/{id}/cancelar` — UC19):** transiciona uma encomenda ativa (`ABERTA`, `EM_PREPARACAO` ou `PRONTA`) para `CANCELADA` exigindo confirmação explícita e preservando sinais existentes.

---

## Mudanças no contrato de `GET /api/encomendas` e `GET /api/encomendas/{id}` para o Frontend

Em relação ao contrato inicial do PR #37 (que servia apenas como stub para a UC14), o frontend deve incorporar os seguintes ajustes:

1. **Envelope paginado em `GET /api/encomendas`:**
   - **Antes (PR #37):** retornava um array JSON direto `EncomendaResponse[]` sem paginação nem filtros.
   - **Agora (UC15):** segue o padrão de `/api/produtos` e `/api/vendas`, retornando um objeto paginado `ConsultaEncomendasResponse`:
     ```json
     {
       "registros": [ /* EncomendaDetalheResponse */ ],
       "pagina": 0,
       "tamanho": 20,
       "totalRegistros": 1,
       "totalPaginas": 1
     }
     ```
2. **Novos campos em cada registro (`EncomendaDetalheResponse`) e em `GET /api/encomendas/{id}`:**
   - Todos os campos anteriores de `EncomendaResponse` (`id`, `contaId`, `autorId`, `referenciaPedido`, `contatoOpcional`, `descricao`, `totalCombinado`, `entregaPrevista`, `situacao`, `vendaGeradaId`, `itens`, `criadaEm`) **foram mantidos com os mesmos nomes e tipos**.
   - Adicionados:
     - `versao` (`Long`): versão atual do registro para controle de concorrência otimista nas chamadas de `PUT /{id}`, `PATCH /{id}/situacao`, `POST /{id}/concluir` e `POST /{id}/cancelar` (também incluído no `EncomendaResponse` do `POST /api/encomendas`).
     - `pendenteEntrega` (`boolean`): `true` quando `situacao` é `ABERTA`, `EM_PREPARACAO` ou `PRONTA`; `false` quando `ENTREGUE` ou `CANCELADA`.
     - `proximasSituacoesPermitidas` (`string[]`): próximo estado aceito na rota `PATCH /api/encomendas/{id}/situacao` (`["EM_PREPARACAO"]` quando `ABERTA`, `["PRONTA"]` quando `EM_PREPARACAO`, `[]` nos demais estados).
     - `acoesDisponiveis` (`string[]`): ações de negócio habilitadas para a encomenda no estado atual (`EDITAR`, `ATUALIZAR_SITUACAO`, `CONCLUIR`, `CANCELAR`).
     - `historico` (`HistoricoSituacaoEncomendaResponse[]`): trilha de auditoria preenchida no detalhe `GET /api/encomendas/{id}` e nas respostas de mutação (`PUT`, `PATCH`, `POST /{id}/concluir`, `POST /{id}/cancelar`).
     - `financeiro` (`ResumoFinanceiroEncomendaResponse`): resumo financeiro separado do estado operacional (`obrigacaoId`, `valorDevidoVigente`, `totalRecebido`, `totalDevolvido`, `saldoInformado`, além das listas `recebimentos` e `devolucoes` no detalhe).

---

## 1. UC14 — Cadastrar encomenda (`POST /api/encomendas`)

### Cabeçalhos
- `Authorization: Bearer <accessToken>`
- `Idempotency-Key: <string até 100 chars>` *(opcional; também aceita `operacaoId` UUID no corpo)*

### Corpo da requisição (`CadastrarEncomendaRequest`)
É obrigatório informar `descricao` (texto livre) **ou** pelo menos um item em `itens` (ou ambos). Produtos informados em `itens[].produtoId` devem pertencer à conta ativa e não estar arquivados (`UC06`); itens apenas descritivos (`produtoId: null`) também são aceitos.

```json
{
  "operacaoId": "a2b7c3d4-e5f6-7890-1234-567890abcdef",
  "referenciaPedido": "Maria Aniversário",
  "contatoOpcional": "11999998888",
  "descricao": "Bolo de chocolate 2kg com morangos",
  "totalCombinado": 120.00,
  "entregaPrevista": "2026-12-20",
  "itens": [
    {
      "produtoId": "550e8400-e29b-41d4-a716-446655440000",
      "descricaoSnapshot": "Bolo de chocolate 2kg",
      "quantidade": 1.000,
      "precoUnitario": 120.00
    }
  ]
}
```

### Resposta (`201 Created` — `EncomendaResponse`)
Inclui cabeçalho `Location: /api/encomendas/{id}`.

```json
{
  "id": "8f9e1d2c-3b4a-5c6d-7e8f-9a0b1c2d3e4f",
  "contaId": "11111111-1111-1111-1111-111111111111",
  "autorId": "22222222-2222-2222-2222-222222222222",
  "referenciaPedido": "Maria Aniversário",
  "contatoOpcional": "11999998888",
  "descricao": "Bolo de chocolate 2kg com morangos",
  "totalCombinado": 120.00,
  "entregaPrevista": "2026-12-20",
  "situacao": "ABERTA",
  "vendaGeradaId": null,
  "versao": 0,
  "itens": [
    {
      "id": "99887766-5544-3322-1100-aabbccddeeff",
      "produtoId": "550e8400-e29b-41d4-a716-446655440000",
      "descricaoSnapshot": "Bolo de chocolate 2kg",
      "quantidade": 1.000,
      "precoUnitario": 120.00
    }
  ],
  "criadaEm": "2026-11-30T23:00:00Z"
}
```

---

## 2. UC15 — Consultar encomendas e entregas pendentes

### 2.1. Listar encomendas (`GET /api/encomendas`)

#### Parâmetros de query (`ConsultaEncomendasFiltro` — todos opcionais)
- `de` (`YYYY-MM-DD`): data inicial de `entregaPrevista`.
- `ate` (`YYYY-MM-DD`): data final de `entregaPrevista` (`de <= ate`).
- `entregaPrevista` (`YYYY-MM-DD`): atalho para filtrar uma data exata de entrega prevista.
- `situacao`: `ABERTA`, `EM_PREPARACAO`, `PRONTA`, `ENTREGUE` ou `CANCELADA`.
- `naoEntregues` (`true`/`false`): quando `true`, filtra apenas encomendas pendentes de entrega (`ABERTA`, `EM_PREPARACAO`, `PRONTA`). Não pode ser combinado com `situacao=ENTREGUE` ou `situacao=CANCELADA`.
- `referencia` (texto até 100 caracteres): busca parcial insensível a maiúsculas/minúsculas em `referenciaPedido` e `descricao`.
- `pagina` (inteiro `>= 0`, padrão `0`).
- `tamanho` (inteiro `1..100`, padrão `20`).

Ordenação padrão: `entregaPrevista ASC, criadaEm DESC, id ASC`.

#### Resposta (`200 OK` — `ConsultaEncomendasResponse`)
```json
{
  "registros": [
    {
      "id": "8f9e1d2c-3b4a-5c6d-7e8f-9a0b1c2d3e4f",
      "contaId": "11111111-1111-1111-1111-111111111111",
      "autorId": "22222222-2222-2222-2222-222222222222",
      "referenciaPedido": "Maria Aniversário",
      "contatoOpcional": "11999998888",
      "descricao": "Bolo de chocolate 2kg com morangos",
      "totalCombinado": 120.00,
      "entregaPrevista": "2026-12-20",
      "situacao": "ABERTA",
      "pendenteEntrega": true,
      "vendaGeradaId": null,
      "versao": 0,
      "criadaEm": "2026-11-30T23:00:00Z",
      "itens": [
        {
          "id": "99887766-5544-3322-1100-aabbccddeeff",
          "produtoId": "550e8400-e29b-41d4-a716-446655440000",
          "descricaoSnapshot": "Bolo de chocolate 2kg",
          "quantidade": 1.000,
          "precoUnitario": 120.00
        }
      ],
      "proximasSituacoesPermitidas": [
        "EM_PREPARACAO"
      ],
      "acoesDisponiveis": [
        "EDITAR",
        "ATUALIZAR_SITUACAO",
        "CONCLUIR",
        "CANCELAR"
      ],
      "historico": [],
      "financeiro": {
        "obrigacaoId": "77777777-7777-7777-7777-777777777777",
        "valorDevidoVigente": 120.00,
        "totalRecebido": 30.00,
        "totalDevolvido": 0.00,
        "saldoInformado": 90.00,
        "recebimentos": [],
        "devolucoes": []
      }
    }
  ],
  "pagina": 0,
  "tamanho": 20,
  "totalRegistros": 1,
  "totalPaginas": 1
}
```

### 2.2. Detalhar encomenda (`GET /api/encomendas/{id}`)

Retorna `200 OK` com `EncomendaDetalheResponse`, incluindo as listas completas de `itens`, `proximasSituacoesPermitidas`, `acoesDisponiveis`, `historico` (trilha de auditoria) e `financeiro` (`recebimentos` e `devolucoes` vinculados à obrigação financeira única).

---

## 3. UC16 — Editar encomenda (`PUT /api/encomendas/{id}`)

Permite alterar referência, contato, descrição, itens, data de entrega prevista e total combinado enquanto a encomenda estiver em estado editável (`ABERTA`, `EM_PREPARACAO`, `PRONTA`). Preserva integralmente os sinais/recebimentos existentes e atualiza `valorDevidoVigente` na obrigação financeira caso já exista.

### Cabeçalhos
- `Authorization: Bearer <accessToken>`
- `Idempotency-Key: <string até 100 chars>` *(opcional, recomendado)*

### Corpo da requisição (`EditarEncomendaRequest`)
```json
{
  "referenciaPedido": "Maria Silva",
  "contatoOpcional": "11988887777",
  "descricao": "Bolo de chocolate 2kg + 50 brigadeiros",
  "totalCombinado": 150.00,
  "entregaPrevista": "2026-12-22",
  "versao": 0,
  "itens": [
    {
      "produtoId": "550e8400-e29b-41d4-a716-446655440000",
      "descricaoSnapshot": "Bolo de chocolate 2kg",
      "quantidade": 1.000,
      "precoUnitario": 120.00
    }
  ]
}
```

### Resposta (`200 OK` — `EncomendaDetalheResponse`)
Retorna a encomenda atualizada com `versao` incrementada, `financeiro.saldoInformado` recalculado e novo registro em `historico`.

---

## 4. UC17 — Atualizar andamento da encomenda (`PATCH /api/encomendas/{id}/situacao`)

Também aceita `PUT /api/encomendas/{id}/situacao` e `POST /api/encomendas/{id}/situacao`.
Altera apenas o estado operacional de preparação (`ABERTA -> EM_PREPARACAO` e `EM_PREPARACAO -> PRONTA`), sem gerar venda nem movimentação financeira.

### Cabeçalhos
- `Authorization: Bearer <accessToken>`
- `Idempotency-Key: <string até 100 chars>` *(obrigatório)*

### Corpo da requisição (`AlterarSituacaoEncomendaRequest`)
```json
{
  "situacaoDestino": "EM_PREPARACAO",
  "versao": 1
}
```

### Resposta (`200 OK` — `EncomendaDetalheResponse`)
Retorna a encomenda no novo estado com `versao` incrementada, `proximasSituacoesPermitidas` e `acoesDisponiveis` atualizadas.

---

## 5. UC18 — Concluir encomenda e vincular venda (`POST /api/encomendas/{id}/concluir`)

Também atende em `POST /api/encomendas/{id}/conclusao`.
Conclui a encomenda (`situacao = "ENTREGUE"`), delega a criação da única `Venda` correspondente ao `RegistrarVendaService.registrarDeEncomenda(...)` (`origem = "ENCOMENDA"`, `encomendaOrigemId = id`, `totalRegistrado = totalCombinado`), baixa o estoque dos produtos de catálogo com acompanhamento habilitado e vincula a `ObrigacaoFinanceira` compartilhada (`encomendaId` + `vendaId`) para que sinais previamente recebidos não sejam duplicados.

### Cabeçalhos
- `Authorization: Bearer <accessToken>`
- `Idempotency-Key: <string até 100 chars>` *(obrigatório)*

### Corpo da requisição (`ConcluirEncomendaRequest`)
```json
{
  "versao": 2,
  "ocorrencia": {
    "data": "2026-12-22",
    "hora": "15:30:00",
    "fuso": "America/Sao_Paulo"
  },
  "formaPagamentoInformada": "PIX"
}
```
*(Os campos `ocorrencia.hora`, `ocorrencia.fuso` e `formaPagamentoInformada` são opcionais.)*

### Resposta (`200 OK` — `EncomendaDetalheResponse`)
Retorna a encomenda com `situacao: "ENTREGUE"`, `pendenteEntrega: false`, `vendaGeradaId` preenchido com o UUID da venda vinculada e o bloco `financeiro` preservando os recebimentos existentes sem duplicação.

---

## 6. UC19 — Cancelar encomenda (`POST /api/encomendas/{id}/cancelar`)

Também atende em `POST /api/encomendas/{id}/cancelamento`.
Cancela a encomenda (`situacao = "CANCELADA"`), preservando o histórico e quaisquer sinais/recebimentos já informados (sem criar devolução automática fictícia). Se a encomenda já estiver `CANCELADA`, retorna `200 OK` de forma idempotente.

### Cabeçalhos
- `Authorization: Bearer <accessToken>`
- `Idempotency-Key: <string até 100 chars>` *(obrigatório)*

### Corpo da requisição (`CancelarEncomendaRequest`)
```json
{
  "versao": 1,
  "motivo": "Cliente adiou o evento",
  "confirmado": true
}
```
*(Se `confirmado` for enviado como `false`, a operação é recusada com `409 Conflict` e a encomenda permanece ativa.)*

### Resposta (`200 OK` — `EncomendaDetalheResponse`)
Retorna a encomenda com `situacao: "CANCELADA"`, `pendenteEntrega: false` e recebimentos preservados em `financeiro`.

---

## Respostas de erro padronizadas (`ProblemDetail` — RFC 9457)

| Status HTTP | Situação | Formato / Propriedades extras |
|---|---|---|
| `400 Bad Request` | Campos obrigatórios ausentes, formatos inválidos, `Idempotency-Key` ausente, período de filtro inválido (`de > ate`) ou combinação incompatível de filtros (`naoEntregues=true` com `situacao=ENTREGUE`). | `detail: "Erro! Dados inválidos."` e mapa `campos: { "<campo>": "<mensagem>" }` |
| `401 Unauthorized` | Token JWT ausente, inválido ou expirado. | `ProblemDetail` padrão |
| `404 Not Found` | Encomenda ou produto de catálogo inexistente ou pertencente a outra conta (`RT01`). | `detail: "Erro! Encomenda não encontrada."` / `"Erro! Produto não encontrado."` |
| `409 Conflict` | Conta ativa não selecionada na sessão; nem descrição nem itens informados; produto arquivado; transição de situação proibida; encomenda já concluída/cancelada ao tentar editar; total editado menor que o valor já recebido; versão (`versao`) desatualizada / concorrência otimista; ou reutilização de `Idempotency-Key` com payload diferente (`codigo: "CHAVE_OPERACAO_CONFLITANTE"`). | `detail: "<mensagem explicativa da regra>"` |

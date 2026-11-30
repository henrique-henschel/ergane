# UC01 — Contrato REST do backend

As rotas protegidas recebem `Authorization: Bearer <accessToken>`. O cliente usa `refreshToken` para renovar a sessão. O desbloqueio por biometria é local ao dispositivo.

| Método e rota | Entrada | Sucesso |
| --- | --- | --- |
| `POST /api/cadastros` | `nome`, `email`, `senha`, `nomeConta` opcional | `201` com usuário e conta criada, se solicitada |
| `POST /api/sessoes` | `email`, `senha` | `201` com credenciais e prazos da sessão |
| `POST /api/sessoes/renovacoes` | `refreshToken` | `200` com credenciais rotacionadas e prazos da sessão |
| `GET /api/sessoes` | Sem corpo | `200` com as sessões ativas do usuário |
| `POST /api/sessoes/atual/revogar` | Sem corpo | `200` com a confirmação de revogação |
| `POST /api/sessoes/{id}/revogar` | `senha` | `200` com a confirmação de revogação |
| `POST /api/sessoes/revogar-todas` | `senha` | `200` com a quantidade de sessões revogadas |
| `GET /api/contas` | Sem corpo | `200` com as contas acessíveis, ordenadas por nome e ID |
| `GET /api/perfil` | Sem corpo | `200` com `usuarioId`, `nome`, `email` do usuário autenticado |
| `PUT /api/perfil` | `nome` | `200` com o perfil atualizado |
| `GET /api/contas/{contaId}` | Sem corpo | `200` com `contaId`, `nome`, `papel`, `fusoHorario` da conta ativa |
| `PUT /api/contas/{contaId}` | `nome` | `200` com os dados atualizados da conta ativa, apenas para proprietário |
| `GET /api/contas/{contaId}/acessos` | Sem corpo | `200` com membros ativos da conta selecionada, apenas para proprietário e administrador |
| `GET /api/sessoes/atual/conta` | Sem corpo | `200` com `contaId`, que pode ser `null` |
| `PUT /api/sessoes/atual/conta` | `contaId` | `200` com o `contaId` autorizado |
| `POST /api/contas/{contaId}/acessos/{acessoId}/revogar` | `senha` | `204` sem corpo |

Cada item de `GET /api/contas` contém `contaId`, `nome` e `papel`. O papel é `PROPRIETARIO`, `ADMINISTRADOR` ou `FUNCIONARIO`. A listagem independe da seleção atual e retorna `[]` quando o usuário não tem vínculo ativo com uma conta ativa.

O `PUT` atualiza a seleção da sessão atual e registra a preferência do usuário. Um novo login restaura a preferência se tanto a conta quanto o vínculo estiverem ativos. Sessões já abertas mantêm suas seleções. Quando o acesso à conta selecionada deixa de ser válido, a leitura da seleção devolve `{"contaId":null}`.

Proprietários podem revogar vínculos de administradores e funcionários. Administradores podem revogar vínculos de funcionários. A revogação se restringe ao vínculo da conta indicada e preserva as sessões e os demais vínculos do usuário afetado.

Erros usam `ProblemDetail`. Credenciais inválidas, sessão inválida e senha de confirmação incorreta retornam `401`. Um bloqueio temporário retorna `429` com `Retry-After`. Uma conta, sessão ou vínculo fora da autorização do usuário retorna `404`.

Nas rotas de revogação com senha, a resposta de senha incorreta inclui `codigo: SENHA_CONFIRMACAO_INVALIDA`. Esse código permite ao cliente conservar a sessão autenticada e exibir o erro no campo de confirmação.

O perfil permite alterar o próprio nome. O email permanece disponível para consulta. Os nomes do perfil e da conta devem ter de 1 a 100 caracteres após a remoção dos espaços das extremidades. O fuso horário é informativo.

A listagem da equipe contém `acessoId`, `nome`, `papel` e `podeRevogar`. A revogação continua exigindo a senha do gestor e validando novamente seus privilégios no servidor. Consultas e edições de uma conta específica exigem a conta ativa da sessão (`409` na ausência de seleção e `404` se o identificador for de outra conta).

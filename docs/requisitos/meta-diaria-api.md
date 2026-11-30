# Contrato da meta diária de vendas

A meta diária de Ajustes configura o valor desejado de vendas válidas para o dia atual da conta ativa. O dia é determinado pelo fuso horário da conta. O registro fica associado exclusivamente àquele dia e àquela conta.

As duas rotas exigem `Authorization: Bearer <accessToken>` e conta ativa selecionada na sessão. Qualquer vínculo ativo pode consultar. Proprietários e administradores podem gravar.

| Rota | Ação | Resultado |
|---|---|---|
| `GET /api/vendas/metas/diaria` | Consulta a meta e o total realizado no dia atual | `200` com data, fuso, valor-alvo, valor realizado e versão |
| `PUT /api/vendas/metas/diaria` | Cria ou atualiza a meta para a data retornada na consulta | `200` com os dados e a versão resultante |

A resposta de consulta sem meta mantém `valorAlvo` e `versao` nulos. `valorRealizado` é a soma dos totais das vendas válidas por data de ocorrência. Recebimentos e vendas canceladas ficam fora dessa soma.

```json
{
  "data": "2026-11-30",
  "fusoHorario": "America/Sao_Paulo",
  "valorAlvo": null,
  "valorRealizado": 0.00,
  "versao": null
}
```

No `PUT`, envie a data e a versão retornadas na consulta, incluindo versão nula para criar a meta. O valor-alvo em reais deve ser positivo, com até dez dígitos na parte inteira e duas casas decimais.

```json
{
  "data": "2026-11-30",
  "valorAlvo": 300.00,
  "versao": null
}
```

| Erro | Condição |
|---|---|
| `400` | Data ausente ou inválida, valor-alvo fora dos limites ou versão negativa. |
| `401` | Credencial ausente ou inválida. |
| `404` | Conta inacessível ou vínculo sem permissão para gravar. |
| `409` | Conta ativa não selecionada, data que deixou de ser o dia atual, versão desatualizada ou gravação concorrente. |

A política de avisos de atingimento da meta, incluindo entrega e reaviso, segue pendente em D10. O cálculo do total é consultável independentemente da entrega de avisos. [UC29 e D10](casos-de-uso.md)

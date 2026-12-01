# Alinhamento do app mobile ao design V4

Análise feita antes das correções (branch `fix/design-v4-alinhamento`, a partir de `develop` em `38fb48b`).
Referência: skill `ergane-mobile-ui` (imagens em `assets/telas/`, tokens, componentes e telas).

Legenda de severidade: **A** = estrutura/fluxo visual diferente · **M** = medida, token ou componente fora do padrão · **B** = detalhe.

---

## 1. Inventário: referência → rota → componente

| # | Referência | Rota em `src/app/` | Componente | Lote |
|---|---|---|---|---|
| 1.1 | `BoasVindas` | `index.js` (estado visitante) | `screens/acesso/BoasVindas.js` | c |
| 1.2 | `Entrar` | `entrar.js` | `screens/acesso/Formularios.js` → `Entrar` | c |
| 1.3 | `CriarConta` | `cadastro/index.js` | `Formularios.js` → `CriarConta` | c |
| 1.4 | `CriarNegocio` | `cadastro/negocio.js` | `Formularios.js` → `CriarNegocio` | c |
| 1.5 | `EscolherNegocio` | `index.js`, `trocar-negocio.js` | `screens/acesso/EscolherNegocio.js` | c |
| 1.6 | `Desbloquear` | `index.js` (estado bloqueado) | `screens/acesso/Desbloquear.js` | c |
| 2.1 | `Main` | `(negocio)/(abas)/inicio.js` | `screens/inicio/Inicio.js` | c |
| 2.2 | `Vender` | `(negocio)/vender/index.js` | `screens/venda/Vender.js` | b |
| 2.3 | `Revisar` | `(negocio)/vender/revisar.js` | `screens/venda/RevisarVenda.js` | b |
| 2.4 | `Sucesso` | `(negocio)/vender/sucesso.js` | `screens/venda/VendaRegistrada.js` | b |
| 2.5 | `Vendas` | `(negocio)/(abas)/historico/index.js` | `screens/venda/HistoricoVenda.js` | b |
| 2.6 | `VendaDetalhe` | `(negocio)/(abas)/historico/[id].js` | `screens/venda/DetalheVenda.js` | b |
| 2.7 | `CancelarVenda` | sem rota (sheet dentro de Sucesso e DetalheVenda) | `screens/venda/CancelarVenda.js` | b |
| 3.1 | `Gestao` | `(negocio)/(abas)/gestao.js` | `screens/inicio/Gestao.js` | c |
| 3.2 | `Produtos` | `(negocio)/(abas)/produtos/index.js` | `screens/gestao/Produtos.js` | a |
| 3.3 | `ProdutoNovo` | `(negocio)/produtos/novo.js`, `produtos/[id]/editar.js` | `screens/NovoProdutoScreen.js` | a |
| 3.4 | `ProdutoDetalhe` | `(negocio)/produtos/[id]/index.js` | `screens/gestao/DetalhesProdutos.js` | a |
| 3.5 | `AjustarEstoque` | sem rota (sheet dentro do detalhe; `?estoque=1`) | `screens/gestao/AjustarEstoque.js` | a |
| 3.6 | `CategoriasLista` | `(negocio)/categorias/index.js` | `screens/gestao/Categorias.js` | a |
| 3.7 | `Vazio` | estado vazio de `produtos/index.js` | `Produtos.js` → `CatalogoVazio` | a |
| 4.1 | `Encomendas` | `(negocio)/encomendas/index.js` | componente na própria rota + `screens/encomendas/componentes.js` | c |
| 4.2 | `EncomendaNova` | `(negocio)/encomendas/nova.js` | idem | c |
| 4.3 | `EncomendaDetalhe` | `(negocio)/encomendas/[id].js` | idem | c |
| 5.1 | `AReceber` | `(negocio)/a-receber.js` | `screens/operacao/Recebimentos.js` → `AReceber` | c |
| 5.2 | `Receber` | `(negocio)/(abas)/historico/[id]/recebimento.js` | `screens/venda/InformarRecebimento.js` | b |
| 5.3 | `Conferir` | `(negocio)/conferir/index.js` | `Recebimentos.js` → `Conferir` | c |
| 5.4 | `Complementar` | `(negocio)/conferir/complementar.js` | `Recebimentos.js` → `Complementar` | c |
| 6.1 | `Analises` | `(negocio)/analises/index.js` | `screens/analises/Analises.js` | c |
| 6.2 | `Semanas` | `(negocio)/analises/semanas.js` | `Analises.js` → `Semanas` | c |
| 6.3 | `Exportar` | `(negocio)/exportar.js` | `screens/analises/Exportar.js` | c |
| 6.4 | `Proxima` | `(negocio)/assistente.js` | `screens/ia/Assistente.js` | c |
| 6.5 | `Avanca` | `(negocio)/avanca.js` | `screens/operacao/Avanca.js` | c |
| 7.1 | `Ajustes` | `ajustes.js` (fora de `(negocio)`) | `screens/ajustes/Ajustes.js` | c |
| 7.2 | `Equipe` | `(negocio)/equipe.js` | `screens/ajustes/Equipe.js` | c |
| 7.3 | `Avisos` | `(negocio)/alertas.js` | componente na própria rota | c |
| 7.4 | `Restrito` | `(negocio)/restrito.js` | componente na própria rota | c |
| 8.1 | `Sincronizacao` | `(negocio)/sincronizacao/index.js` | `screens/operacao/Sincronizacao.js` | c |
| 8.2 | `Conflito` | `(negocio)/sincronizacao/conflito.js` | `Sincronizacao.js` → `Conflito` | c |

**Referência sem tela:** nenhuma. Todas as 38 têm componente. Encomendas, Avisos e Restrito têm o componente dentro de `src/app/`, contrariando o `AGENTS.md`; mover para `src/screens/` fica fora deste escopo.
**Tela sem referência:** `categorias/nova.js` e `categorias/[id].js` (`CategoriaFormulario`), `desenvolvedor.js` e `DetalheAjuste` (`ajustes.js`). Seguem o padrão mais próximo: `ProdutoNovo` para o formulário e `Ajustes` para o resto.

---

## 2. Fundação: o que falta no tema, nos ícones e nas primitivas

### 2.1 Tokens (`apps/mobile/theme.js`)
O `theme.js` do repositório **já contém** todos os tokens da skill. É um superconjunto: tem a mais `marca.lavandaTexto`, `acesso.*` e `categoria` por tema. **Nenhum token diverge.** Faltam os valores abaixo, que hoje aparecem soltos no código:

| Token proposto | Valor | Uso (componentes.md) |
|---|---|---|
| `espaco.x0_5` | 2 | `gap` entre título e subtítulo da linha |
| `medida.selo.padding` *(ou `medida.seloPadding`)* | 10 | padding horizontal do selo e do selo do card |
| `medida.chipPadding` | 18 | padding horizontal do chip |
| `medida.cardProduto.nomeAltura` | 40 | nome do card de produto (2 × 20) |
| `medida.cardProduto.seloAltura` | 28 | selo "Restam 3" sobre a mídia |
| `medida.icone` `{ pequeno: 16, botao: 18, padrao: 20 }` + `traco` `{ produto: 1.6, padrao: 2, cabecalho: 2.2, botao: 2.4, stepper: 2.8 }` | — | tamanhos e traços do `Icone` |
| `medida.ilustracaoVazio` `{ cartao: 96, central: 112, altura: 200 }` | — | ilustração do catálogo vazio (proporção de ilustração) |
| `opacidade` `{ pressionado: 0.76, desabilitado: 0.4, marcaDagua: 0.14, esgotado: 0.6 }` | — | hoje há 0.35, 0.45, 0.48, 0.7 etc. espalhados |

### 2.2 Ícones (`src/screens/acesso/icones.js`)
O arquivo do repositório já tem **todos** os paths de `assets/icones.js`, mais `send` e `more`. Faltam paths para desenhos que hoje vêm de `@expo/vector-icons`, de `View` ou de caractere:

| Nome | Onde aparece | Hoje |
|---|---|---|
| `arrow` (→) | "Revisar →" (Vender), botão da barra do carrinho | `chev` |
| `som` | Ajustes › Som ao registrar | path local em `Ajustes.js` |
| `biometria` | Ajustes › Entrar com biometria | path local em `Ajustes.js` |
| `aviso` / `meta` | Avisos | `MaterialCommunityIcons` (`package-variant-closed`, `target`) → usar `box` e `target` já existentes |

Nenhum outro ícone novo é necessário: `tag`, `search`, `edit`, `archive`, `list`, `pix`, `cash`, `card`, `clock`, `filter`, `share` e `download` já existem.

### 2.3 Ícone de produto
- `src/utils/iconeProduto.js` (`sugerirIcone`) devolve nomes do `MaterialCommunityIcons` e é usado por `Vender.js` e `NovoProdutoScreen.js`.
- `Produtos.js`, `DetalhesProdutos.js` e `Categorias.js` têm, **cada um**, sua própria função "obterTipoIcone" e desenham pastel, coxinha, talher, bebida e doce com `View` (≈ 400 linhas).
- Proposta: `src/utils/produtoIcone.js` com `representacaoDoProduto(nome, categoria, tema)` (lógica da skill, cores de `tema.categoria`), mais um componente `MidiaProduto` em `src/components/` (tamanhos 40, 48, card e hero). `sugerirIcone` passa a usar a mesma tabela `PALAVRAS` e continua devolvendo `{ icone, palavra }`, para a prévia de Novo produto ("Ícone escolhido pela palavra 'pastel'"). As cinco telas usam o componente.

### 2.4 Primitivas existentes: correções
| Primitiva | Divergência | Correção |
|---|---|---|
| `Icone` | traço fixo 2 | prop `traco` (padrão 2) |
| `Botao` | só `principal / destaque / secundario / contorno`; altura única 56 | variantes `suave`, `risco` e `texto`; prop `tamanho="medio"` (48) |
| `Campo` | sem prefixo "R$", sem `*` de obrigatório | props `prefixo` e `obrigatorio` |
| `BotaoIcone` | sem feedback de toque; não aceita a variante imersiva (`rgba(255,255,255,.1)`) | `pressed` 0.76; prop `variante` |
| `CabecalhoV4` | não alinha o título à esquerda (Receber); voltar sempre visível (Sucesso usa X) | props `alinhamento` e `icone` (`back`/`close`) |
| `TelaV4` | `gap: 16` fixo no conteúdo; sem título grande | prop `tituloGrande`/`subtitulo`; componente `TituloSecao` (32/16) em vez do `gap` |
| `FolhaV4` | fecha só por rota (`voltarPara`); subtítulo em `apoio` (deveria ser `corpo`, `marginTop: 4`) | prop `onFechar` para uso como componente (AjustarEstoque, CancelarVenda, filtro do histórico) |
| `LinhaV4` | título `corpoForte` e 2 linhas (deveria ser `corpo`, 1 linha); valor `apoioForte` (deveria ser `corpoForte`); lead com raio 14 (o lead de ícone é círculo); `gap: 8` (deveria ser 16); divisória cobre a largura toda (deveria começar em 72 ou 16); sem selo na linha do subtítulo; sem `pressed` | alinhar à spec "Grupo e linha"; props `selo`, `lead` (ícone, avatar, mídia) e `risco` |
| `OpcoesV4` | quebra de linha em vez de rolagem horizontal sangrando; padding 16 (deveria ser 18); texto inativo `tinta` (deveria ser `tintaSuave`); opacidade desabilitada 0.48 | `rolagem` horizontal com margem −24; prop `segmentado` (2 itens com `flex: 1`: A receber, Complementar, Exportar) |
| `NotaV4` | `gap: 8` (deveria ser 12) | token |
| `BarraNavegacao` | `paddingHorizontal: 4` (deveria ser 6); sem `BlurView` | `espaco` novo ou `medida.nav.padding`; `expo-blur` já é dependência |

### 2.5 Componentes novos (padrão repetido em 2 telas ou mais)
| Componente | Telas que hoje duplicam |
|---|---|
| `Selo` (texto + `SELOS`) | Produtos, DetalhesProdutos, Encomendas (`SeloPedido`), HistoricoVenda, DetalheVenda, InformarRecebimento, Equipe |
| `Chip` / fileira de chips | Produtos, Vender, NovoProduto, Encomendas (`Chip`), HistoricoVenda, OpcoesV4 |
| `Stepper` (− n +) | Vender (card), RevisarVenda, AjustarEstoque, EncomendaNova (`BotaoQuantidade`) |
| `MidiaProduto` | Produtos, Detalhe, Categorias, Vender, NovoProduto, EncomendaNova/Detalhe, Revisar |
| `CardProduto` | Vender (card de 2 colunas com selo, "+", stepper e borda de carrinho) |
| `Interruptor` | Ajustes (local), NovoProduto (controle de estoque) |
| `Avatar` (iniciais) | `AvatarNegocio`, DetalheVenda, InformarRecebimento, Equipe, EncomendaDetalhe, A receber |
| `RodapeFixo` (insets + degradê) | NovoProduto, CategoriaFormulario, Revisar, Receber, Sucesso, Equipe, Sincronização |
| `ValorDinheiro` (40 px, centavos em `tintaMuitoFraca`) | Início, Sucesso, DetalheVenda, A receber, Análises, Semanas |

`CabecalhoVenda` e `CabecalhoPedido` são removidos em favor de `CabecalhoV4`.

---

## 3. Lote (a): Gestão

### 3.2 Produtos (`gestao/Produtos.js`)
- **M** 11 ícones desenhados com `View` (mais, etiqueta, lupa, pastel, coxinha, talheres, bebida, doce, voltar) → `Icone` / `MidiaProduto`.
- **M** 25 `TouchableOpacity` com 0.7, 0.75, 0.8 e 0.85 → `Pressable` 0.76.
- **M** valores soltos: `gap: 7`, `gap: 6`, `paddingVertical: 28`, `marginTop: 14`.
- **M** chips: padding 16 → 18; texto inativo `tinta` → `tintaSuave`.
- **M** selos: padding 8 → 10; duplicados → `Selo`.
- **M** lista: o card tem `paddingHorizontal: 16` e a divisória para no padding; no design, a divisória vai até a borda direita do card e começa depois do lead.
- **B** "Novo produto": ícone `View` de 11 px → `Icone plus` 18/2.4 em `ctaIcone`.
- **A** "Ver 2 produtos arquivados" (rodapé da lista) **não existe**. Precisa de um filtro de arquivados na listagem: ver a pergunta Q3.
- **B** "Estoque: Todos" (filtro UC04) não está no design. **Mantido** (regra de negócio); fica ao lado de "Ordenar".
- Estados: carregando (spinner no meio, não esqueleto), erro e vazio com filtro existem, mas usam botão `elevada` de 44 → `Botao` suave médio de 48.

### 3.7 Catálogo vazio (`Produtos.js` → `CatalogoVazio`)
- **M** cabeçalho montado à mão com `IconeVoltar` em `View` → `CabecalhoV4`.
- **M** ilustração: 96/112/200, raios 24/26 e deslocamentos ±62 → tokens de ilustração; o cartão central tem sombra no design.
- **M** `marginBottom: 10`, `paddingHorizontal: 12`, `minHeight: 32`, `gap: 10` → escala.
- **M** botão principal à mão → `Botao icone="plus"`; o rodapé deve usar insets.
- **A** link "Vender sem catálogo, por valor" **ausente**. Depende do "Valor avulso" do Vender: ver Q2.

### 3.4 Detalhe do produto (`gestao/DetalhesProdutos.js`)
- **M** 28 raios e 38 espaços soltos (186, 14, 26, 18, 22, 5, 10, 36…); 15 `TouchableOpacity`; ícones voltar, editar, info e produto em `View`.
- **M** botões secundários de 36 e 44 → 48.
- **M** hero: altura 186 fixa → mídia com raio 28 e proporção do design (≈ 200); selo "Restam 3" branco com texto de erro, altura 28.
- **A** card "Vendidos em nov." (segunda métrica) **ausente**: não há dado de vendas por produto na tela. Ver Q4.
- **A** seção **"Ações"** (Editar, Ajustar estoque, Ver vendas deste produto, Arquivar como linha de risco) **ausente**. Hoje há um `CartaoArquivar` inline com confirmação em dois passos. Proposta: usar o grupo de linhas do design, com "Arquivar" abrindo confirmação em `FolhaV4` com botão `risco` (regra de UX writing), e "Ver vendas" abrindo o histórico. Ver Q4.
- **B** card de informações (Diferenciador, Descrição, Custo, Validade; CA4) não está no design. **Mantido** como grupo de linhas.
- **B** texto do card lilás: código "Outras despesas ficam fora da estimativa." × design "Não inclui outras despesas, então não é lucro." Ver Q1.
- Escuro: mantém lavanda nos dois temas (ok).

### 3.3 Novo / editar produto (`NovoProdutoScreen.js`)
- **M** `MaterialCommunityIcons` (5); 13 `TouchableOpacity`; 21 espaços e 4 raios soltos; `CORES` local derivado do tema.
- **M** rodapé `position: 'absolute'; bottom: 16` → `RodapeFixo` com insets.
- **M** campos próprios → `Campo` com `prefixo="R$"` e `obrigatorio`.
- **M** prévia: mídia com `MidiaProduto` 96 e raio 20; texto "Ícone escolhido pela palavra …".
- **A** card "Controlar estoque" (interruptor, quantidade, aviso, "Quando acabar") **não implementado**. O próprio código diz que depende de UC08/D03. **Não vou criar** (é fluxo de dados novo). O card "Mais detalhes" continua no lugar.
- Categoria: chips devem rolar na horizontal sangrando (hoje há `ScrollView` horizontal; ajustar padding e margem).

### 3.5 Ajustar estoque (`gestao/AjustarEstoque.js`)
- **M** reimplementa a sheet (Modal, PanResponder, Animated 260/210 ms) em vez de `FolhaV4` → `FolhaV4 onFechar`, com movimento de 450 ms.
- **M** 13 `TouchableOpacity`, 10 raios e 18 espaços soltos; `+`/`−` com `View`.
- **M** stepper: o "+" é um círculo `selecao` com ícone em verde suave e o "−" é um círculo `preenchimento` (tamanho 56) → `Stepper` grande.
- Estrutura igual ao design (tipo, valor, atalhos +10/+20/+50, "Fica com", botão).

### 3.6 Categorias (`gestao/Categorias.js`) e formulário (`CategoriaFormulario.js`)
- **M** `MaterialCommunityIcons` (10 usos) → `Icone`/`MidiaProduto`; cabeçalho à mão → `CabecalhoV4` com `+`.
- **M** 19 `TouchableOpacity`; 8 raios e 24 espaços soltos; formulário com rodapé `bottom: 16`.
- **M** linhas: lead 40 raio 12, título `corpo`, subtítulo "N produtos", chevron.
- Formulário sem referência: segue `ProdutoNovo` (Campo, RodapeFixo, exclusão em `FolhaV4` com `risco`).

---

## 4. Lote (b): Venda

### 2.2 Vender (`venda/Vender.js`)
- **M** card `width: '48%'`, `minHeight: 155`, `padding: 12` → `CardProduto` com `grade.duasColunas()`, padding 8, mídia quadrada raio 20 na cor da categoria, ícone 56 e marca-d'água 104 (opacidade 0,14, −12°), nome com altura 40, preço `corpo` `tintaSuave`.
- **M** stepper "−/+" em texto, fora da mídia → `Stepper` sobre a mídia (topo 103 em 390) só quando está no carrinho; fora do carrinho, botão "+" branco de 44 com `sombra.botaoFlutuante`. No carrinho, `boxShadow inset 2px tinta` (hoje `borderWidth: 1.5`, que mexe no layout).
- **M** selo "Restam N" / "Esgotado" na mídia **ausente** (o dado de estoque já vem no produto).
- **M** busca: `TextInput` com "⌕" no placeholder → campo com `Icone search`; placeholder "Buscar entre N produtos".
- **M** chips com `flexWrap` → rolagem horizontal sangrando; texto inativo `apoio` → `apoioForte` `tintaSuave`.
- **M** margens 5/8/12/15; `borderRadius: 15`; `padding: 20`.
- **M** barra do carrinho: hoje fixa e "Carrinho vazio" desabilitada; o design pede uma pílula flutuante (`position: absolute`, insets) que **some** com o carrinho vazio; "Revisar" com `arrow` em vez de `chev`.
- **A** cabeçalho: falta a pílula "Valor avulso" à direita do voltar. Ver Q2.
- **B** subtítulo "Selecione os produtos…" não está no design; o design tem a legenda "Mais vendidos primeiro" acima da grade. A ordenação vem da API: manter a legenda só se for verdade. Ver Q1.

### 2.3 Revisar (`venda/RevisarVenda.js`)
- **M** `CabecalhoVenda` → `CabecalhoV4`; 9 `TouchableOpacity`.
- **A** itens: o design tem lead com mídia, "2 × R$ 8,00 = R$ 16,00" e **stepper** por item; o código tem "Remover". O stepper precisa receber `onAlterarQuantidade` na rota (o contexto já tem). Ver Q5.
- **M** total dentro do mesmo card dos itens, "Total" à esquerda e valor em 40 à direita; o código tem um card separado com "N unidades".
- **A** "Como recebeu?" com 4 tiles de ícone (Pix, Dinheiro, Cartão, Depois) × código "Forma de pagamento" com opções e um botão "Dinheiro" separado. Ver Q5 sobre os valores (débito e crédito).
- **A** "O cliente entregou" com chips Exato / R$ 30 / R$ 50 / Outro, mais a linha verde "Devolver de troco" × código com campo de texto. Proposta: chips sugeridos que preenchem `valorEntregue`; "Outro" mostra o campo atual. Ver Q5.
- **M** botão "Confirmar venda de R$ 23,00" no `RodapeFixo`.

### 2.4 Sucesso (`venda/VendaRegistrada.js`)
- Já usa tokens e `Pressable`. **M** cabeçalho com X e título "Venda #1048" centralizado em `apoioForte` → `CabecalhoV4 icone="close"`.
- **B** subtítulo do design "24ª venda de hoje · R$ 271,00 no dia" × código "Recebimento ainda não informado." (sem dado). Ver Q1.
- **B** recibo: faltam os entalhes laterais e o tracejado (o código tem algo parecido; conferir na captura). "Recebido em dinheiro" e "Troco devolvido" aparecem quando há troco.
- **M** botões "Enviar recibo" e "Desfazer" → `Botao secundario medio` (48).

### 2.5 Vendas / histórico (`venda/HistoricoVenda.js`)
- **M** cabeçalho montado à mão duas vezes → `CabecalhoV4` com `filter`.
- **M** 27 `TouchableOpacity`.
- **M** filtro: `Modal` próprio com "●/○" em texto e "Fechar" textual → `FolhaV4` com `OpcoesV4`/rádio e botão X.
- **M** segundo `Modal` de "detalhe" dentro do histórico, também com "Fechar" textual. Ver se ainda é usado (a rota `/historico/[id]` existe); se for, `FolhaV4`.
- **A** chips de período (Hoje, Ontem, 7 dias, Mês) estão **no topo** no design; no código ficam dentro do filtro. Proposta: chips no topo, filtro só para pagamento e situação (mesmos valores).
- **M** resumo: 3 métricas num card branco único; os rótulos do código ("válido nesta página", "vendas na página") são honestos com a paginação e **ficam** (regra: não afirmar o que não se sabe).
- **M** linhas: lead circular com ícone do pagamento; selo "A receber" ou "Cancelada" na linha do subtítulo; valor riscado quando cancelada.
- Paginação "Anterior / Próxima" **mantida** (não está no design).

### 2.6 Detalhe da venda (`venda/DetalheVenda.js` + rota `historico/[id].js`)
- **M** `CabecalhoVenda` → `CabecalhoV4` com `share`; ícones "▤" e "↙" em texto → `MidiaProduto`/`Icone receive`.
- **M** seções Itens / Pagamento / Ações como grupo de linhas: "Cancelar venda" vira linha de risco e "Corrigir venda" aparece se já houver a ação.
- **M** `marginX` soltos (5) e um `borderRadius` solto.
- **M** **a rota** `historico/[id].js` (e `recebimento.js`) usa `temaAtual(useColorScheme())` e `SafeAreaView` do RN: **ignora a aparência escolhida em Ajustes** → `useTema()` e `TelaV4`/`ConsultaV4`.

### 2.7 Cancelar venda (`venda/CancelarVenda.js`)
- Já usa `Pressable` e tokens, mas é uma sheet própria → `FolhaV4 onFechar`.
- **A** "Motivo" (chips Registrei errado / Cliente desistiu / Outro) **ausente**. O código diz que o cancelamento ainda não existe na API. Não vou criar campo sem API: ver Q6.
- **M** botão `risco` ("Cancelar venda") e `texto` ("Manter venda") → novas variantes do `Botao`.

### 5.2 Receber (`venda/InformarRecebimento.js`)
- **M** `CabecalhoVenda alinhamento="esquerda"` → `CabecalhoV4 alinhamento="esquerda"`; 11 `TouchableOpacity`.
- **M** campo de valor com borda de foco de 2 (o design mostra o estado de foco) → `Campo prefixo="R$"`.
- **B** opções: o código separa Débito e Crédito; o design tem "Cartão". **Mantido** (valores da API). Ver Q5.
- **M** card "Falta agora › Vai faltar"; nota info; `RodapeFixo`.

---

## 5. Lote (c): demais telas

Telas já construídas com as primitivas V4 (sem `TouchableOpacity`, sem valores soltos). Quase todas as divergências somem quando `LinhaV4`, `OpcoesV4`, `TelaV4` e `Botao` forem corrigidos (§2.4). Abaixo, só o que é específico de cada tela.

| Tela | Divergências |
|---|---|
| **Início** (`Inicio.js`) | **M** rótulo "Hoje · Vendido" × "Hoje · Café da Rosa ▾" (nome do negócio + troca): ver Q1. **B** valor de venda "A receber" deveria ficar em `tintaFraca`, sem "+"; hoje tudo está em `sucesso`. **B** linha da venda com `minHeight: 56` e lead raio 12 (design: 40, raio 12, ok). |
| **Gestão** (`Gestao.js`) | **M** card `width: '47%'` → `grade.duasColunas()`; voltar à mão → `BotaoIcone`. **B** descrições fixas × contadores do design ("18 ativos · 2 em falta"), que dependem de dados: mantidas. **A** "Thiago" × "Proxima": ver Q7. Subtítulo "Seu negócio em um só lugar." × "Tudo do {negócio} em um lugar.": ver Q1. |
| **Encomendas** (lista, nova, detalhe) | **M** `CabecalhoPedido` e `Chip` duplicados → `CabecalhoV4` / `Chip`; selo com padding 12 → 10. **M** Nova: `Campo` "Total combinado (R$)" → `Campo prefixo="R$"`; itens com `MidiaProduto` e `Stepper`; "Adicionar item" com círculo verde. **M** Detalhe: falta a barra de etapas (Aberta → Em preparo → Pronta → Entregue) e "Cancelar encomenda" como link de risco. Ver na captura se os dados existem. |
| **Avisos** (`alertas.js`) | **M** `MaterialCommunityIcons` (4) e `TouchableOpacity` (3); cabeçalho à mão → `CabecalhoV4` com `sliders`. Estrutura alinhada. |
| **Ajustes** (`Ajustes.js`) | **M** `Interruptor` e paths de ícone locais → `Interruptor` compartilhado e `icones.js`. **B** papel no masculino ("Proprietário") × selo "Proprietária": `SELOS` usa o feminino. Ver Q1. Estrutura alinhada. |
| **Equipe** | Correto com `TelaV4`; falta `Avatar` + `Selo` na linha do subtítulo e o rodapé "Convidar pessoa". |
| **Análises** (imersiva) | Já escura nos dois temas (`temas.escuro`). Chips "Vendido/Recebido" com seleção branca; cards 545/ticket médio; card lilás com "Não inclui despesas, então não é lucro." Conferir na captura. **B** `BotaoIcone` sem a variante imersiva. |
| **Semanas** | Cards empilhados coloridos com sobreposição; conferir na captura. Cabeçalho com seletor de mês (pílula) em vez de título. |
| **Exportar** | `FolhaV4` ok; lista de tipos com rádio à direita; Período e Formato segmentados; "Gerar arquivo" com ícone; "Conhecer o plano Avança" como `texto`. |
| **Proxima** (`ia/Assistente.js`) | **A** identidade "Thiago" × "Proxima" (Q7). Imersiva: gradiente roxo no topo, cards de sugestão, campo com botão verde de envio. Conferir na captura. |
| **Avança** | **A** layout diferente: hero forest com linha do tempo (Hoje, Dia 12, Dia 14), dois cards de plano lado a lado com rádio e selo "−17%", "Sem cartão de crédito", CTA "Começar 14 dias grátis". O código tem uma lista simples e uma nota "indisponível". O CTA não pode prometer assinatura que não existe (Q6). |
| **Restrito** | Valores derivados (`medida.linha + espaco.x8`) → token de ilustração. Estrutura alinhada. |
| **A receber** | **M** segmentado 2 itens (flex 1); total em `dinheiro` com centavos fracos; linhas com avatar do cliente (se o dado existir). Rótulo "Recebimentos" × "Movimentos": ver Q1. |
| **Conferir** | **M** data em `tipo.titulo` (hoje `secao`); "Devoluções" ausente (sem dado); bloco "Vendeu algo e não registrou?" num card branco com botão `suave` (hoje `secundario` solto). |
| **Complementar** | Sheet ok. O formulário (valor + forma) **não existe**: o código mostra "indisponível neste serviço". Não vou criar sem API (Q6). |
| **Sincronização / Conflito** | **A** O design mostra a fila offline (Pendente/Enviando/Enviada/Conflito) e a escolha do conflito; o app ainda não tem fila offline (o código diz isso). Alinho cabeçalho, faixa "Sem conexão" (só quando offline, se houver sinal de rede) e linhas; **não** invento a fila (Q6). |
| **Acesso** (6 telas) | Construídas com `TelaAcesso`/`Botao`/`Campo`. Alinhadas na estrutura. **B** `BotaoVoltar` local duplica `BotaoIcone`; "Esqueci minha senha" e a nota de biometria: conferir na captura; `Titulo` ok. |

---

## 6. Telas que provavelmente não vou conseguir verificar no web

Dependem de API autenticada ou de recurso nativo: todas dentro de `(negocio)`, que exigem sessão. Sem a API local rodando, só **Boas-vindas, Entrar, Criar conta e Criar negócio** renderizam com dados. Desbloquear depende de `expo-local-authentication` (não roda no web). Proposta: subir a `apps/api` local (sem alterá-la) com um usuário de teste, se você tiver o ambiente; senão, verifico só por código e listo as telas.

## 7. Base atual
- `npm test`: 79/79 passam.
- `npm run lint`: 7 erros `import/no-unresolved` (`expo-print`, `expo-sharing`, `expo-blur`, `expo-linear-gradient`, `react-native-gifted-charts`). Estão no `package.json`, mas **não** em `node_modules`: falta `npm install`. Não são erros de código.

---

## 8. Resultado da implementação

### Fundação
- **Tokens novos** (`theme.js`): `espaco.x0_5`; `medida` (`avatarGrande`, `seloPadding`, `chipPadding`, `botaoPadding`, `pilulaPadding`, `campoMultilinha`, `bordaFoco`, `bordaSelecao`, `interruptor.padding/curso`, `nav.padding`, `cardProduto.nomeAltura/nomeLinha/seloAltura/seloRaio/marcaDaguaGiro/marcaDaguaRecuo`, `midiaLista/midiaHero/midiaPrevia`, `stepper`, `sheet.arrastarFechar/velocidadeFechar`, `icone`, `traco`, `ilustracao`, `restrito`); `opacidade`; `imersiva`; `interruptorBotao` (claro/escuro); `movimento.duracao.pulso`. Nenhum token existente mudou de valor.
- **Ícones** redesenhados (traço arredondado, grade 24, mesmos nomes) e novos: `arrow`, `checkCirculo`, `biometria`, `eyeOff`, `shieldCheck`, `som`, `camera`, `mic`, `percent`, `pin`, `pinCheck`. Ícones de produto mantêm a silhueta do design.
- **Ícone de produto**: `utils/produtoIcone.js` (palavra → categoria → iniciais) substitui `utils/iconeProduto.js` e os desenhos com `View`.
- **Componentes**: `Tocavel` (escala 0,97 + opacidade 0,76, háptico), `Movimento` (`Entrada`, `Rebote`, `useTransicoes`), `Controles` (`Chip`, `FileiraChips`, `Selo`, `Stepper`, `Interruptor`, `Radio`, `OpcaoRadio`), `Midia` (`MidiaProduto`, `Avatar`, `LeadIcone`), `CardProduto`, `Blocos` (`RodapeFixo`, `ValorDinheiro`, `Esqueleto`, `TituloSecao`).
- **Primitivas corrigidas**: `Botao` (suave, risco, texto, médio 48), `Campo` (prefixo, sufixo, obrigatório, multilinha), `CabecalhoV4`, `TelaV4` (título grande, rodapé fixo com insets), `FolhaV4` (arrasto para fechar, 450 ms, teclado), `LinhaV4` (spec de 64), `OpcoesV4`, `NotaV4`, `BarraNavegacao` (vidro + pílula animada), `CarregandoRota` (esqueleto).
- **Dependências**: `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-haptics` (via `npx expo install`).
- `CabecalhoVenda` removido; rotas de venda passam a respeitar a aparência escolhida (antes liam `useColorScheme`).

### Funções que o design mostra e a API não tem
A interface está desenhada, mas a ação fica desabilitada e com uma nota: valor avulso, cancelar venda, complementar vendas, mudar etapa e cancelar encomenda (o serviço não pode ser alterado), convites da equipe, assinatura Avança, recuperação de senha, aviso mínimo e bloqueio de estoque, e fila offline.

### Verificação visual
Export web capturado no Chrome headless a 390 × 844, claro e escuro: Boas-vindas, Entrar e Criar conta conferem com as referências. As demais telas dependem da API autenticada (Docker/Postgres indisponível neste ambiente) e **não foram verificadas visualmente**.

### Checagens
`npm test` 79/79; `eslint` 0 erros (os 17 avisos de antes continuam); nenhuma ocorrência de `MaterialCommunityIcons`, `TouchableOpacity`, `borderRadius` numérico, espaço numérico ou cor crua em `src/`; nenhuma alteração fora de `apps/mobile`.

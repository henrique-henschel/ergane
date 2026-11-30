import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { criarApiAjustes } from '../services/ajustes.js';
import { PAGAMENTOS_PADRAO } from '../services/preferenciasAjustes.js';
import { formatarCentavos, formatarEntradaDinheiro, paraCentavos, paraDecimalApi } from '../utils/dinheiro.js';
import { salvarPreferenciasVendas, useAparencia, usePreferenciasVendas } from './ProvedorAparencia.js';

const papeis = { PROPRIETARIO: 'Proprietário', ADMINISTRADOR: 'Administrador', FUNCIONARIO: 'Funcionário' };
const semDesfazer = 'O cancelamento de vendas ainda não está disponível. Nenhum tempo para desfazer está ativo.';
const semResumo = 'O envio do resumo diário depende de um canal de notificações e ainda está indisponível.';
const formatoData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const personalidadesThiago = [
  { id: 'AMIGAVEL', rotulo: 'Amigável', descricao: 'Próximo, espontâneo e acolhedor. É o estilo padrão.' },
  { id: 'PROFISSIONAL', rotulo: 'Profissional', descricao: 'Objetivo, organizado e analítico, com naturalidade.' },
  { id: 'PROFESSOR', rotulo: 'Professor', descricao: 'Paciente e didático, com explicações passo a passo.' },
];
const opcoesComunicacao = [
  { id: 'detalhadas', rotulo: 'Respostas detalhadas', descricao: 'Desligado: respostas mais curtas.' },
  { id: 'tecnica', rotulo: 'Linguagem técnica', descricao: 'Desligado: linguagem mais simples.' },
  { id: 'exemplos', rotulo: 'Usar exemplos' },
  { id: 'humor', rotulo: 'Humor moderado', descricao: 'Desligado: tom mais sério.' },
];

function nomeValido(nome) {
  const valor = nome.trim();
  if (!valor || valor.length > 100) throw new Error('Informe um nome de até 100 caracteres.');
  return valor;
}

function dataFormatada(data) {
  const instante = new Date(data);
  return data && Number.isFinite(instante.getTime()) ? formatoData.format(instante) : 'Data indisponível';
}

export function useAjustes(sessao, navegar) {
  const { conta, requisitar } = sessao;
  const contaId = conta.contaId;
  const proprietario = conta.papel === 'PROPRIETARIO';
  const podeGerir = proprietario || conta.papel === 'ADMINISTRADOR';
  const api = useMemo(() => criarApiAjustes(requisitar, contaId), [requisitar, contaId]);
  const { aparencia, erroAparencia, recarregarAparencia, salvarAparencia, tema } = useAparencia();
  const [tentativaVendas, definirTentativaVendas] = useState(0);
  const cargaVendas = usePreferenciasVendas(contaId, tentativaVendas);
  const [dados, definirDados] = useState(null);
  const [errosDeCarga, definirErrosDeCarga] = useState({});
  const [carregando, definirCarregando] = useState(true);
  const [ocupado, definirOcupado] = useState(null);
  const [mensagem, definirMensagem] = useState(null);
  const [erro, definirErro] = useState(null);
  const [erroDetalhe, definirErroDetalhe] = useState(null);
  const [painel, definirPainel] = useState(null);
  const [valor, definirValor] = useState('');
  const [rascunhoThiago, definirRascunhoThiago] = useState(null);
  const lock = useRef(null);
  const versaoCarga = useRef(0);

  const carregar = useCallback(async () => {
    const versao = ++versaoCarga.current;
    definirCarregando(true);
    const consultas = ['perfil', 'thiago', 'conta', 'dispositivos', 'metaDia', ...(podeGerir ? ['equipe'] : [])];
    const resultados = await Promise.allSettled(consultas.map((nome) => api[nome]()));
    if (versao !== versaoCarga.current) return;
    const recebidos = {};
    const falhas = {};
    resultados.forEach((resposta, indice) => {
      const nome = consultas[indice];
      if (resposta.status === 'fulfilled') recebidos[nome] = resposta.value;
      else falhas[nome] = resposta.reason.message;
    });
    definirDados((anteriores) => ({ ...anteriores, ...recebidos }));
    definirErrosDeCarga(falhas);
    definirCarregando(false);
  }, [api, podeGerir]);

  useEffect(() => {
    carregar();
    return () => { ++versaoCarga.current; };
  }, [carregar]);

  function abrir(tipo, inicial = '', alvo = null) {
    if (lock.current) return;
    definirErroDetalhe(null);
    definirValor(inicial);
    definirPainel({ tipo, alvo });
  }

  function fechar() {
    if (lock.current) return;
    definirValor('');
    definirRascunhoThiago(null);
    definirErroDetalhe(null);
    definirPainel(null);
  }

  async function executar(chave, tarefa, sucesso) {
    if (lock.current || carregando && ['editarPerfil', 'dadosNegocio', 'metaDia', 'removerAcesso', 'removerSessao'].includes(chave)) return;
    lock.current = chave;
    definirOcupado(chave);
    definirErro(null);
    definirMensagem(null);
    definirErroDetalhe(null);
    try {
      await tarefa();
      if (sucesso) definirMensagem(sucesso);
      lock.current = null;
      fechar();
    } catch (falha) {
      if (painel) definirErroDetalhe(falha.message);
      else definirErro(falha.message);
      if (['removerSessao', 'removerAcesso'].includes(chave)) definirValor('');
      if (chave === 'metaDia' && falha.status === 409) await carregar();
    } finally {
      lock.current = null;
      definirOcupado(null);
    }
  }

  function atualizarDado(nome, recebido) {
    definirDados((atuais) => ({ ...atuais, [nome]: recebido }));
  }

  function salvarVendas(chave, valorNovo) {
    return executar(chave, () => salvarPreferenciasVendas(contaId, {
      ...cargaVendas.valores, [chave]: valorNovo,
    }), 'Preferência de vendas salva.');
  }

  const contaExibida = dados?.conta ?? conta;
  const alvoMeta = paraCentavos(dados?.metaDia?.valorAlvo);
  const realizado = paraCentavos(dados?.metaDia?.valorRealizado);
  const estiloThiago = personalidadesThiago.find(({ id }) => id === dados?.thiago?.personalidade)?.rotulo;
  const opcoes = {
    editarPerfil: () => abrir('editarPerfil', dados?.perfil?.nome),
    aparencia: (valorNovo) => executar('aparencia', () => salvarAparencia(valorNovo), 'Aparência salva.'),
    thiago: () => abrir('thiago'),
    somVenda: (valorNovo) => salvarVendas('somVenda', valorNovo),
    pagamentoPadrao: () => abrir('pagamentoPadrao'),
    metaDia: () => abrir('metaDia', alvoMeta == null ? '' : formatarEntradaDinheiro(alvoMeta)),
    tempoDesfazer: () => abrir('tempoDesfazer'),
    dadosNegocio: () => abrir('dadosNegocio', contaExibida.nome),
    equipe: () => abrir('equipe'),
    biometria: (ligar) => executar('biometria',
      ligar ? sessao.ativarBiometria : sessao.desativarBiometria,
      ligar ? 'Biometria ativada.' : 'Biometria desativada.'),
    dispositivos: () => abrir('dispositivos'),
    sair: () => abrir('sair'),
  };

  const titulos = {
    editarPerfil: 'Editar perfil', pagamentoPadrao: 'Pagamento padrão', metaDia: 'Meta do dia',
    tempoDesfazer: 'Tempo para desfazer', dadosNegocio: 'Dados do negócio', equipe: 'Equipe e permissões',
    dispositivos: 'Seus dispositivos', removerSessao: 'Revogar sessão', removerAcesso: 'Revogar acesso',
    sair: 'Sair deste dispositivo',
    thiago: 'Como o Thiago responde',
  };

  function campo(id, rotulo, extras = {}) {
    return { id, rotulo, valor, aoAlterar: definirValor, ...extras };
  }

  function detalhePara({ tipo, alvo }) {
    const padrao = { titulo: titulos[tipo], aoFechar: fechar, ocupado: Boolean(ocupado), erro: erroDetalhe };
    const fonte = { editarPerfil: 'perfil', thiago: 'thiago', dadosNegocio: 'conta', dispositivos: 'dispositivos', equipe: 'equipe', metaDia: 'metaDia' }[tipo];
    if (fonte && carregando) return { ...padrao, descricao: 'Buscando dados atualizados…' };
    if (fonte && errosDeCarga[fonte]) {
      return { ...padrao, erro: errosDeCarga[fonte], aoAtualizar: carregar, ocupado: carregando };
    }
    if (tipo === 'editarPerfil') return {
      ...padrao,
      campos: [
        campo('nome', 'Nome', { maxLength: 100, autoCapitalize: 'words' }),
        { id: 'email', rotulo: 'E-mail', valor: dados?.perfil?.email ?? '', somenteLeitura: true },
      ],
      textoConfirmar: 'Salvar perfil',
      aoConfirmar: () => executar(tipo, async () => atualizarDado('perfil', await api.salvarPerfil(nomeValido(valor))), 'Perfil atualizado.'),
    };
    if (tipo === 'thiago') {
      const preferencias = rascunhoThiago ?? dados.thiago;
      const alterar = (chave, novoValor) => definirRascunhoThiago((atual) => ({
        ...(atual ?? dados.thiago), [chave]: novoValor,
      }));
      return {
        ...padrao,
        descricao: 'Escolha a personalidade e o estilo das próximas respostas. Suas escolhas valem em todos os seus negócios.',
        opcoes: personalidadesThiago.map((opcao) => ({
          ...opcao,
          selecionado: opcao.id === preferencias.personalidade,
          aoPressionar: () => alterar('personalidade', opcao.id),
        })),
        interruptores: opcoesComunicacao.map((opcao) => ({
          ...opcao,
          ligado: preferencias[opcao.id],
          aoPressionar: (ligado) => alterar(opcao.id, ligado),
        })),
        textoConfirmar: 'Salvar preferências',
        aoConfirmar: () => executar(tipo, async () => {
          atualizarDado('thiago', await api.salvarThiago(preferencias));
        }, 'Preferências do Thiago salvas.'),
      };
    }
    if (tipo === 'pagamentoPadrao') return {
      ...padrao,
      descricao: 'Forma sugerida ao iniciar uma venda neste negócio. Você pode alterá-la durante a venda.',
      opcoes: PAGAMENTOS_PADRAO.map((opcao) => ({
        ...opcao,
        selecionado: opcao.valor === cargaVendas?.valores?.pagamentoPadrao,
        aoPressionar: () => salvarVendas(tipo, opcao.valor),
      })),
    };
    if (tipo === 'metaDia') return {
      ...padrao,
      descricao: realizado == null ? undefined : `Vendido no dia: ${formatarCentavos(realizado)}. ${podeGerir ? '' : 'A edição exige acesso de gestão.'}`.trim(),
      campos: [campo('meta', 'Valor da meta (R$)', {
        keyboardType: 'numeric', maxLength: 13, somenteLeitura: !podeGerir,
        aoAlterar: (texto) => definirValor(formatarEntradaDinheiro(texto)),
      })],
      textoConfirmar: 'Salvar meta',
      aoConfirmar: podeGerir && dados?.metaDia ? () => executar(tipo, async () => {
        const valorAlvo = paraDecimalApi(valor);
        if (!valorAlvo || valorAlvo < 0) throw new Error('Informe uma meta maior que zero.');
        if (valorAlvo > 9_999_999_999.99) throw new Error('Informe até dez dígitos antes dos centavos.');
        const { data, versao } = dados.metaDia;
        atualizarDado('metaDia', await api.salvarMetaDia({ data, versao, valorAlvo }));
      }, 'Meta do dia salva.') : undefined,
    };
    if (tipo === 'tempoDesfazer') return { ...padrao, descricao: semDesfazer };
    if (tipo === 'analises') return {
      ...padrao, titulo: 'Análises',
      descricao: 'A consulta de análises ainda não está disponível com os dados deste negócio.',
    };
    if (tipo === 'dadosNegocio') return {
      ...padrao,
      descricao: proprietario ? undefined : 'A edição do nome está disponível para o proprietário.',
      campos: [
        campo('nome', 'Nome do negócio', { maxLength: 100, somenteLeitura: !proprietario }),
        { id: 'fuso', rotulo: 'Fuso horário', valor: contaExibida.fusoHorario ?? '', somenteLeitura: true },
      ],
      textoConfirmar: 'Salvar negócio',
      aoConfirmar: proprietario ? () => executar(tipo, async () => {
        atualizarDado('conta', await api.salvarConta(nomeValido(valor)));
        await sessao.atualizar();
      }, 'Negócio atualizado.') : undefined,
    };
    if (tipo === 'equipe') return {
      ...padrao,
      descricao: podeGerir
        ? 'Os convites e as mudanças de papel ainda estão indisponíveis.'
        : 'A gestão da equipe está disponível para proprietários e administradores.',
      itens: dados?.equipe?.map((membro) => ({
        id: membro.acessoId, rotulo: membro.nome, descricao: papeis[membro.papel] ?? membro.papel,
        acao: membro.podeRevogar ? 'Revogar acesso' : null,
        aoPressionar: membro.podeRevogar ? () => abrir('removerAcesso', '', membro) : undefined,
      })),
    };
    if (tipo === 'dispositivos') return {
      ...padrao,
      descricao: 'Sessões ativas da sua conta.',
      itens: dados?.dispositivos?.map((sessaoAtiva) => ({
        id: sessaoAtiva.sessaoId,
        rotulo: sessaoAtiva.atual ? 'Este dispositivo' : 'Outra sessão',
        descricao: `Início: ${dataFormatada(sessaoAtiva.criadoEm)} · Expira: ${dataFormatada(sessaoAtiva.expiraEm)}`,
        acao: sessaoAtiva.atual ? 'Sair' : 'Revogar',
        aoPressionar: () => sessaoAtiva.atual ? abrir('sair') : abrir('removerSessao', '', sessaoAtiva),
      })),
    };
    if (tipo === 'removerAcesso' || tipo === 'removerSessao') {
      const removerAcesso = tipo === 'removerAcesso';
      return {
        ...padrao,
        descricao: removerAcesso ? `Remover o acesso de ${alvo.nome} a este negócio?` : 'A sessão escolhida será encerrada no servidor.',
        campos: [campo('senha', 'Confirme sua senha', { senha: true, maxLength: 200 })],
        textoConfirmar: removerAcesso ? 'Revogar acesso' : 'Revogar sessão',
        aoConfirmar: () => executar(tipo, async () => {
          if (!valor) throw new Error('Informe sua senha para confirmar.');
          if (removerAcesso) {
            await api.removerAcesso(alvo.acessoId, valor);
            atualizarDado('equipe', dados.equipe.filter(({ acessoId }) => acessoId !== alvo.acessoId));
          } else {
            await api.removerSessao(alvo.sessaoId, valor);
            atualizarDado('dispositivos', dados.dispositivos.filter(({ sessaoId }) => sessaoId !== alvo.sessaoId));
          }
        }, removerAcesso ? 'Acesso revogado.' : 'Sessão revogada.'),
      };
    }
    return {
      ...padrao,
      descricao: 'Você precisará entrar novamente para acessar seus negócios neste dispositivo.',
      textoConfirmar: 'Sair deste dispositivo',
      aoConfirmar: () => executar('sair', sessao.sair),
    };
  }

  const estados = Object.fromEntries(Object.keys(opcoes).map((chave) => [chave, {
    ocupado: ocupado === chave, indisponivel: Boolean(ocupado && ocupado !== chave),
  }]));
  if (carregando) {
    for (const chave of ['editarPerfil', 'dadosNegocio', 'metaDia', 'equipe', 'dispositivos']) {
      estados[chave] = { ocupado: true };
    }
  }
  const vendasIndisponiveis = !cargaVendas?.valores;
  estados.somVenda = { ...estados.somVenda, indisponivel: vendasIndisponiveis || Boolean(ocupado),
    explicacao: cargaVendas?.erro };
  estados.pagamentoPadrao = { ...estados.pagamentoPadrao, indisponivel: vendasIndisponiveis || Boolean(ocupado),
    explicacao: cargaVendas?.erro };
  estados.resumoDiario = { indisponivel: true, explicacao: semResumo };
  estados.biometria = { ...estados.biometria,
    indisponivel: Boolean(ocupado) || (!sessao.podeAtivarBiometria && !sessao.biometriaAtiva),
    explicacao: sessao.podeAtivarBiometria || sessao.biometriaAtiva
      ? undefined : 'A biometria segura não está disponível neste dispositivo.' };

  return {
    tema,
    detalhe: painel ? detalhePara(painel) : null,
    tela: {
      tema,
      perfil: dados?.perfil,
      conta: contaExibida,
      preferencias: { ...cargaVendas?.valores, aparencia, estiloThiago, metaDiaCentavos: alvoMeta, biometria: sessao.biometriaAtiva },
      dispositivosAtivos: dados?.dispositivos?.length,
      totalEquipe: dados?.equipe?.length,
      acoes: opcoes,
      estados,
      carregando,
      erro: erro ?? erroAparencia ?? cargaVendas?.erro
        ?? (Object.keys(errosDeCarga).length ? 'Alguns dados de Ajustes não puderam ser atualizados.' : null),
      mensagem,
      aoRecarregar: () => {
        if (lock.current) return;
        definirErro(null);
        if (erroAparencia) recarregarAparencia();
        if (cargaVendas?.erro) definirTentativaVendas((numero) => numero + 1);
        carregar();
      },
      onNavegar: (destino) => {
        if (lock.current) return;
        if (destino === 'analises') abrir('analises');
        else navegar(destino);
      },
    },
  };
}

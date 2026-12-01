// UC07: lista de categorias do negócio com a quantidade de produtos ativos de cada uma,
// mais a linha "Sem categoria" (produtos sem associação continuam utilizáveis, CA1). CategoriasLista.png.

import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { espaco, medida, raio } from '../../../theme';
import { useSessao } from '../../auth/ProvedorSessao';
import { Esqueleto } from '../../components/Blocos';
import { Entrada } from '../../components/Movimento';
import { BotaoIcone, CartaoV4, LinhaV4, NotaV4, TelaV4 } from '../../components/TelaV4';
import { useTema } from '../../hooks/useTema';
import { listarCategorias } from '../../services/categorias';
import { listarProdutos } from '../../services/produtos';
import { FILTROS_PRODUTOS_INICIAIS } from '../../utils/filtrosProdutos';
import { paletaDaCategoria } from '../../utils/produtoIcone';
import { Botao, Icone } from '../acesso/componentes';

// Apenas visual: o ícone não é salvo na API. Cores da categoria vêm de tema.categoria (tokens.md).
const ICONE_DA_PALETA = { salgados: 'talher', bebidas: 'suco', doces: 'brigadeiro', outros: 'tag' };

export function estiloPadraoCategoria(tema) {
  const [fundo, cor] = tema.categoria.outros;
  return { icone: 'tag', fundo, cor };
}

export function estiloDaCategoria(nome, tema) {
  const paleta = paletaDaCategoria(nome);
  const [fundo, cor] = tema.categoria[paleta];
  return { icone: ICONE_DA_PALETA[paleta], fundo, cor };
}

export function textoQuantidade(quantidade) {
  return `${quantidade} ${quantidade === 1 ? 'produto' : 'produtos'}`;
}

/** Lead quadrado (40, raio 12) na cor da categoria. */
export function LeadCategoria({ estilo, tamanho = medida.lead }) {
  return (
    <View style={[styles.lead, { width: tamanho, height: tamanho, backgroundColor: estilo.fundo }]}>
      <Icone nome={estilo.icone} cor={estilo.cor} tamanho={tamanho / 2} traco={medida.traco.lista} />
    </View>
  );
}

export default function Categorias({ onVoltar, onNovaCategoria, onSelecionarCategoria, onAbrirSemCategoria }) {
  const { requisitar } = useSessao();
  const tema = useTema();

  const [estado, setEstado] = useState({ estado: 'carregando', categorias: [], erro: null });
  const [semCategoria, setSemCategoria] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativa = true;
    setEstado((atual) => ({ ...atual, estado: 'carregando', erro: null }));
    listarCategorias(requisitar)
      .then((categorias) => {
        if (ativa) setEstado({ estado: 'pronto', categorias: categorias || [], erro: null });
      })
      .catch((erro) => {
        if (ativa) setEstado((atual) => ({ ...atual, estado: 'erro', erro: erro.message }));
      });
    // Contagem de "Sem categoria" reaproveita a consulta do UC04; se falhar, a linha fica sem número
    listarProdutos(requisitar, { ...FILTROS_PRODUTOS_INICIAIS, categoria: 'sem' }, 0)
      .then((pagina) => {
        if (ativa) setSemCategoria(pagina.totalRegistros);
      })
      .catch(() => {
        if (ativa) setSemCategoria(null);
      });
    return () => {
      ativa = false;
    };
  }, [requisitar, tentativa]);

  function linha({ chave, nome, quantidade, estilo, onPress, indice }) {
    return (
      <Entrada key={chave} indice={indice}>
        <LinhaV4 tema={tema} divisoria={indice > 0} rotulo={nome} lead={<LeadCategoria estilo={estilo} />}
          detalhe={quantidade !== null && quantidade !== undefined ? textoQuantidade(quantidade) : undefined}
          onPress={onPress} />
      </Entrada>
    );
  }

  let lista;
  if (estado.estado === 'carregando') {
    lista = <Esqueleto altura={medida.linha * 4} />;
  } else if (estado.estado === 'erro') {
    lista = (
      <View style={styles.estado}>
        <NotaV4 tema={tema} cor={tema.erro} icone="alert">{estado.erro || 'Não foi possível carregar as categorias.'}</NotaV4>
        <Botao variante="secundario" tamanho="medio" icone="sync" onPress={() => setTentativa((atual) => atual + 1)}>Tentar de novo</Botao>
      </View>
    );
  } else {
    lista = (
      <CartaoV4 tema={tema}>
        {estado.categorias.map((categoria, indice) => linha({
          chave: categoria.id,
          nome: categoria.nome,
          quantidade: categoria.quantidadeProdutos,
          estilo: estiloDaCategoria(categoria.nome, tema),
          onPress: onSelecionarCategoria ? () => onSelecionarCategoria(categoria) : undefined,
          indice,
        }))}
        {linha({
          chave: 'sem-categoria',
          nome: 'Sem categoria',
          quantidade: semCategoria,
          estilo: estiloPadraoCategoria(tema),
          onPress: onAbrirSemCategoria,
          indice: estado.categorias.length,
        })}
      </CartaoV4>
    );
  }

  return (
    <TelaV4 titulo="Categorias" onVoltar={onVoltar}
      direita={onNovaCategoria ? <BotaoIcone nome="plus" rotulo="Nova categoria" tema={tema} onPress={onNovaCategoria} /> : undefined}>
      {lista}
      <NotaV4 tema={tema}>
        Só dá para apagar uma categoria sem produtos. Com produtos, mova-os antes ou renomeie a categoria.
      </NotaV4>
    </TelaV4>
  );
}

const styles = StyleSheet.create({
  lead: { borderRadius: raio.r12, alignItems: 'center', justifyContent: 'center' },
  estado: { gap: espaco.x3 },
});

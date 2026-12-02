import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { espaco, medida, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { Botao } from '../acesso/componentes';
import { FolhaV4, NotaV4 } from '../../components/TelaV4';
import { FileiraChips, Stepper } from '../../components/Controles';
import { formatarSaldo } from '../../utils/produtoExibicao';

const TIPOS = [
  { id: 'Contagem', rotulo: 'Contagem' },
  { id: 'Entrada', rotulo: 'Entrada' },
  { id: 'Perda', rotulo: 'Perda' },
];

function arredondarSaldo(valor) {
  return Math.max(0, Math.round(Number(valor) * 1000) / 1000);
}

export default function AjustarEstoque({ produto, visivel, onFechar, onConfirmar, salvando = false, erro = null }) {
  const tema = useTema();
  const quantidade = produto?.quantidade?.saldo;
  const possuiSaldo = quantidade !== null && quantidade !== undefined
    && Number.isFinite(Number(quantidade)) && Number(quantidade) >= 0;
  const estoqueAtual = possuiSaldo ? arredondarSaldo(quantidade) : null;
  const [tipoAjuste, setTipoAjuste] = useState('Contagem');
  const [valor, setValor] = useState(null);
  const [aberturaAnterior, setAberturaAnterior] = useState({ visivel: false, produtoId: produto?.id });
  if (visivel && (!aberturaAnterior.visivel || aberturaAnterior.produtoId !== produto?.id)) {
    setAberturaAnterior({ visivel: true, produtoId: produto?.id });
    setTipoAjuste(possuiSaldo ? 'Entrada' : 'Contagem');
    setValor(null);
  } else if (!visivel && aberturaAnterior.visivel) {
    setAberturaAnterior({ visivel: false, produtoId: produto?.id });
  }

  if (!produto) return null;

  const ajusteValido = valor !== null
    && (tipoAjuste === 'Contagem' || (possuiSaldo && valor > 0));
  const novoEstoque = ajusteValido
    ? tipoAjuste === 'Entrada'
      ? estoqueAtual + valor
      : tipoAjuste === 'Perda'
        ? estoqueAtual - valor
        : valor
    : null;
  const diferenca = ajusteValido && possuiSaldo ? novoEstoque - estoqueAtual : null;
  const resumo = ajusteValido
    ? tipoAjuste === 'Contagem'
      ? `${formatarSaldo(novoEstoque)} unidades`
      : `${diferenca > 0 ? '+' : ''}${formatarSaldo(diferenca)} unidades`
    : 'Informe a quantidade';

  function limitar(novoValor) {
    const quantidadeAjustada = Math.max(0, arredondarSaldo(novoValor));
    return tipoAjuste === 'Perda' && possuiSaldo
      ? Math.min(estoqueAtual, quantidadeAjustada)
      : quantidadeAjustada;
  }

  function selecionarTipo(novoTipo) {
    if (novoTipo !== 'Contagem' && !possuiSaldo) return;
    setTipoAjuste(novoTipo);
    setValor(novoTipo === 'Contagem' ? estoqueAtual : null);
  }

  function confirmar() {
    if (!visivel || !ajusteValido || salvando || !onConfirmar) return;
    onConfirmar({
      tipoAjuste,
      valor,
      novoEstoque,
    });
  }

  return (
    <FolhaV4
      titulo="Ajustar estoque"
      subtitulo={produto.nomeExibicao || produto.nome}
      visivel={visivel}
      onFechar={onFechar}
      bloqueada={salvando}
      rodape={(
        <Botao
          onPress={confirmar}
          carregando={salvando}
          desabilitado={!ajusteValido || !onConfirmar}
        >
          Confirmar ajuste
        </Botao>
      )}
    >
      <View style={[styles.saldo, { backgroundColor: tema.superficie }]}>
        <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Saldo atual</Text>
        <Text style={[tipo.corpoForte, { color: tema.tinta }]}>
          {possuiSaldo
            ? `${formatarSaldo(estoqueAtual)} unidades`
            : produto.quantidade?.situacao === 'SALDO_DESCONHECIDO'
              ? 'Saldo desconhecido'
              : 'Sem controle de estoque'}
        </Text>
      </View>

      <View style={styles.bloco}>
        <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Tipo de ajuste</Text>
        <FileiraChips
          rotulo="Tipo de ajuste"
          valor={tipoAjuste}
          onChange={selecionarTipo}
          tema={tema}
          segmentado
          opcoes={TIPOS.map((opcao) => ({
            ...opcao,
            desabilitado: salvando || (!possuiSaldo && opcao.id !== 'Contagem'),
          }))}
        />
      </View>

      <View style={styles.bloco}>
        <Text style={[tipo.apoioForte, { color: tema.tinta }]}>
          {tipoAjuste === 'Contagem' ? 'Quantidade contada' : 'Quantidade'}
        </Text>
        <Stepper
          variante="grande"
          tema={tema}
          rotulo="Quantidade"
          valor={valor}
          maximo={tipoAjuste === 'Perda' && possuiSaldo ? estoqueAtual : undefined}
          texto={(
            <Text
              maxFontSizeMultiplier={1.3}
              style={[tipo.titulo, styles.quantidade, { color: tema.tinta }]}
            >
              {valor === null ? '—' : formatarSaldo(valor)}
            </Text>
          )}
          onMenos={() => setValor((atual) => limitar((atual ?? 0) - 1))}
          onMais={() => setValor((atual) => limitar((atual ?? 0) + 1))}
        />
        <View style={styles.atalhos}>
          {[1, 5, 10].map((quantidadeAtalho) => (
            <Botao
              key={quantidadeAtalho}
              variante="suave"
              tamanho="medio"
              ajustado
              desabilitado={salvando}
              onPress={() => setValor((atual) => limitar((atual ?? 0) + quantidadeAtalho))}
            >
              +{quantidadeAtalho}
            </Botao>
          ))}
        </View>
      </View>

      <View style={[styles.previsao, { backgroundColor: tema.preenchimento }]}>
        <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>Novo saldo</Text>
        <Text style={[tipo.corpoForte, { color: tema.tinta }]}>
          {novoEstoque === null ? '—' : `${formatarSaldo(novoEstoque)} unidades`}
        </Text>
      </View>
      <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>{resumo}</Text>
      {erro ? <NotaV4 tema={tema} cor={tema.erro} icone="alert">{erro}</NotaV4> : null}
    </FolhaV4>
  );
}

const styles = StyleSheet.create({
  saldo: {
    minHeight: medida.linha,
    padding: espaco.x4,
    borderRadius: medida.cardProduto.raio,
    gap: espaco.x1,
  },
  bloco: { gap: espaco.x3 },
  quantidade: { minWidth: espaco.x10, textAlign: 'center' },
  atalhos: { flexDirection: 'row', justifyContent: 'center', gap: espaco.x3 },
  previsao: {
    minHeight: medida.linha,
    paddingHorizontal: espaco.x4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: medida.cardProduto.raio,
  },
});
